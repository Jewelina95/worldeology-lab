"""Civility Algorithm. Python 3.10+, no external packages.

F[S] is a scalar expected outcome for an assignment indexed by a bit mask.
Bit zero is participant 1. Conditional on a count, sample a uniform subset
independently of the environment. Role-specific assignments use F directly.
"""
from math import comb, fsum, isclose, isfinite, floor
from random import Random

def profile(values):
    """Compute all uniform fixed-count means in one pass over tabulated effects."""
    size=len(values)
    if size < 2 or size & (size-1): raise ValueError("need 2**n values, n >= 1")
    n=size.bit_length()-1
    sums=[0.0]*(n+1)
    for mask,value in enumerate(values):
        if not isfinite(value):raise ValueError('non-finite outcome')
        sums[mask.bit_count()]+=value
    return [total/comb(n,k) for k,total in enumerate(sums)]

def estimate(n,evaluate,reps,seed=0):
    """Each evaluate(mask, tape_seed) is a rollout. Share its external tape
    along a uniform permutation. Independent permutation and tape per repetition.
    Prefix k is exactly uniform among k-subsets. No reuse of endogenous states."""
    if n<1 or reps<1:raise ValueError
    rng=Random(seed)
    out=[0.0]*(n+1)
    for i in range(reps):
        order=rng.sample(range(n),n)
        tape=rng.getrandbits(64)
        mask=0
        out[0]+=evaluate(mask,tape)
        for k,j in enumerate(order,1):
            mask|=1<<j
            out[k]+=evaluate(mask,tape)
    return [v/reps for v in out]

def chain(h,lower=True):
    """Indices of the lower (or upper) hull for already sorted abscissae."""
    if len(h)<2:raise ValueError
    a=[]
    for k,v in enumerate(h):
        if not isfinite(v):raise ValueError
        while len(a)>=2:
            i,j=a[-2],a[-1]
            turn=(j-i)*(v-h[j])-(h[j]-h[i])*(k-j)
            if (turn if lower else -turn)>0:break
            a.pop()
        a.append(k)
    return a

def at(h,path,mu):
    """Return the value and an attaining distribution over counts."""
    from bisect import bisect_left
    if not 0<=mu<=len(h)-1:raise ValueError
    m=bisect_left(path,mu)
    j=path[m]
    if j==mu:return h[j],{j:1.0}
    i=path[m-1];t=(mu-i)/(j-i)
    return ((j-mu)*h[i]+(mu-i)*h[j])/(j-i),{i:1-t,j:t}

def bounds(h,p):
    mu=(len(h)-1)*p
    return tuple(at(h,chain(h,sign),mu) for sign in (True,False))

def inverse(h,m,target):
    """At integer mean m, find the least possible Pr(K != m) and a witness.
    The target and mean are treated as known, not sample estimates."""
    if not isinstance(m,int) or not 0<=m<len(h):raise ValueError
    if target==h[m]:return 0.0,{m:1.0}
    edge,witness=at(h,chain(h,lower=target<h[m]),m)
    if edge==h[m]:raise ValueError("infeasible")
    rho=(target-h[m])/(edge-h[m])
    if rho>1 and isclose(rho,1,rel_tol=1e-12):rho=1.0
    if not 0<=rho<=1:raise ValueError("infeasible")
    q={k:rho*x for k,x in witness.items()}
    q[m]=1-rho
    return rho,q

def predict(h,q):
    if any(k<0 or k>=len(h) or w<0 for k,w in q.items()) or not isclose(fsum(q.values()),1):raise ValueError
    return fsum(h[k]*w for k,w in q.items())

def effects(h):
    slopes=[b-a for a,b in zip(h,h[1:])]
    return slopes,[b-a for a,b in zip(slopes,slopes[1:])]

def common_slope(h,p):
    """Derivative of the expected outcome when all independent rates move together."""
    n=len(h)-1
    if n<1:raise ValueError
    return n*independent(effects(h)[0],p)

def unrestricted(values,p):
    """Sharp bounds given *only* the mean count, with arbitrary assignment.
    Return (value, {bitmask: probability}) for each endpoint.
    Individual rates are unconstrained. 'bounds' uses uniform sets instead."""
    n=len(profile(values))-1
    def extreme(lower):
        arg=[None]*(n+1)
        for mask,v in enumerate(values):
            k=mask.bit_count()
            if arg[k] is None or (v<values[arg[k]] if lower else v>values[arg[k]]):
                arg[k]=mask
        h=[values[i] for i in arg]
        y,w=at(h,chain(h,lower),n*p)
        return y,{arg[k]:prob for k,prob in w.items()}
    return extreme(True),extreme(False)

# Public API. The rows in the essay all use this function.
def binomial(n, p):
    """All Binomial(n,p) probabilities in linear time, scaled at a mode."""
    if not isinstance(n, int) or n < 0 or not 0 <= p <= 1:
        raise ValueError("expected an integer n >= 0 and 0 <= p <= 1")
    if p == 0 or p == 1:
        return [float(i == int(n*p)) for i in range(n+1)]
    m = min(n, floor((n+1)*p))
    w = [0.] * (n+1)
    w[m] = 1.
    for i in range(m, 0, -1):
        w[i-1] = w[i] * i * (1-p) / ((n-i+1)*p)
    for i in range(m, n):
        w[i+1] = w[i] * (n-i) * p / ((i+1)*(1-p))
    total = fsum(w)
    return [v/total for v in w]

def independent(h, p):
    return fsum(v*w for v,w in zip(h, binomial(len(h)-1,p)))

def _first_crossing(h, path, target):
    # h has been oriented toward larger values. Interpolate the first crossing.
    if target <= h[0]:
        return 0.
    for i, j in zip(path, path[1:]):
        if h[j] >= target:
            return (i+(j-i)*(target-h[i])/(h[j]-h[i]))/(len(h)-1)
    return None

def _independent_rate(h, target, tol):
    if target <= h[0]:
        return 0.
    if target > h[-1]:
        return None
    if target == h[-1]:
        return 1.
    # Center first so small tails can still be distinguished near a plateau.
    d = [y-target for y in h]
    a, b = 0., 1.
    while b-a > tol:
        mid = (a+b)/2
        if mid == a or mid == b:
            break
        if independent(d,mid) >= 0:
            b = mid
        else:
            a = mid
    return b

def civility(h, p, target=None, *, tol=1e-12):
    """Solve one participation problem. No case or unit names are required.

    h[k] is the outcome averaged over uniformly chosen k-person sets.
    p is each participant's marginal probability. Conditional on their
    count, participants are exchangeable and external draws are independent.
    The independent result uses a binomial count. The endpoints are sharp
    over all admissible count distributions. Each witness maps counts to
    probabilities. Select a uniform subset after drawing the count.

    With target, h must be nonconstant monotone. On rising rows aim >=target,
    on falling rows aim <=target. Return the first p under favorable timing,
    independence and any timing. None means unattainable. Only the independent
    rate uses bisection (absolute p tolerance, subject to floating point).
    Nonmonotone and constant rows still support the complete forward query.
    """
    h = list(map(float,h))
    p = float(p)
    if len(h)<2 or not all(map(isfinite,h)):
        raise ValueError("enter n+1 finite values, n >= 1")
    if not 0<=p<=1 or not 0<tol<1:
        raise ValueError("p must be in [0,1] and tol in (0,1)")
    n = len(h)-1
    low, high = chain(h), chain(h,False)
    l, qa = at(h,low,n*p)
    u, qb = at(h,high,n*p)
    out = dict(n=n, p=p, independent=independent(h,p), lower=l, upper=u,
               lower_counts=qa, upper_counts=qb)
    if target is None:
        return out
    target = float(target)
    sign = 1 if h[-1]>h[0] else -1
    g = [sign*y for y in h]
    if not isfinite(target) or g[-1]==g[0] or any(a>b for a,b in zip(g,g[1:])):
        raise ValueError("a finite target requires a nonconstant monotone row")
    if sign < 0:
        low,high = high,low
    t = sign*target
    out.update(target=target, goal="at least" if sign>0 else "at most",
               required=dict(favorable=_first_crossing(g,high,t),
                             independent=_independent_rate(g,t,tol),
                             robust=_first_crossing(g,low,t)))
    return out

if __name__ == '__main__':
    from argparse import ArgumentParser
    import json
    from pathlib import Path
    parser = ArgumentParser(description='Calculate the cases in a JSON file.')
    parser.add_argument('file', help='JSON object with h, p, optional target, or a list of such objects')
    args = parser.parse_args()
    cases = json.loads(Path(args.file).read_text(encoding='utf-8'))
    if isinstance(cases,dict):
        cases=[cases]
    def solve_case(c):
        return {'name':c.get('name',''), **civility(c["h"], c["p"], c.get("target"))}
    print(json.dumps([solve_case(c) for c in cases],indent=2,allow_nan=False))
