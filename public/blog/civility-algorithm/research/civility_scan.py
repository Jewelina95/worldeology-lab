"""Exact one-time capacity restoration in one nonnegative reflected queue.

D[i] is the saved weighted queue area if b extra units can be served once at i.
All indices are zero based. a[i] arrives before service at i. q[i] is the
post-service backlog, held for w[i] units of time. The horizon is finite.
No stochastic assumptions. Python 3.10+ with no third-party dependencies.
"""
from itertools import accumulate
from math import isfinite

def scan(q, b=1, w=None):
    """All one-time recoveries of size b. O(n) arithmetic and O(n) storage."""
    if w is None:
        w=[1]*len(q)
    if (len(w)!=len(q) or not isfinite(b) or b<0 or
            any(x<0 or not isfinite(x) for x in q) or
            any(x<=0 or not isfinite(x) for x in w)):
        raise ValueError("Use finite, nonnegative queue and budget, positive weights and matching lengths.")
    n=len(q)
    z=[min(b,x) for x in q]
    P=list(accumulate(w, initial=0))
    d=[0]*(n+1)
    stack=[]
    for i in reversed(range(n)):
        while stack and z[stack[-1]] >= z[i]:
            stack.pop()
        j=stack[-1] if stack else n
        d[i]=z[i]*(P[j]-P[i])+d[j]
        stack.append(i)
    return d[:-1]

def joint(q, repairs, w=None):
    """Weighted area saved by all repairs on one trace, in a single pass."""
    if w is None:
        w=[1]*len(q)
    if (len(w)!=len(q) or len(repairs)!=len(q)
        or any(x<0 or not isfinite(x) for seq in (q,repairs) for x in seq)
        or any(x<=0 or not isfinite(x) for x in w)):
        raise ValueError("Use nonnegative queues and repairs and positive weights of matching length.")
    reduction=area=0
    for backlog_now,extra,weight in zip(q,repairs,w):
        reduction=min(backlog_now,reduction+extra)
        area+=weight*reduction
    return area

def backlog(a,c,q0=0):
    """Lindley recursion for arrivals and service opportunities."""
    if len(a)!=len(c) or q0<0 or any(v<0 for seq in (a,c) for v in seq):
        raise ValueError("Incompatible arrival or capacity vectors.")
    q=[]
    for arrivals,capacity in zip(a,c):
        q0=max(0,q0+arrivals-capacity)
        q.append(q0)
    return q

def replay(a,c,b=1,w=None,q0=0):
    """Independent quadratic reference with one complete re-run per instant."""
    if w is None: w=[1]*len(a)
    original=backlog(a,c,q0)
    d=[]
    for i in range(len(a)):
        new=list(c)
        new[i]+=b
        after=backlog(a,new,q0)
        d.append(sum(t*(before-now) for before,now,t in zip(original,after,w)))
    return d

def signal_trace(batch):
    """Two-second time slots. One batch of blocked greens, then as many normal ones."""
    if batch not in (1,2,5,10):
        raise ValueError("Choose a divisor of 10.")
    a=[]; c=[]; blocked=[]
    for cycle in range(20):
        for t in range(-44,46,2):
            event=(cycle%(2*batch)<batch and t>36)
            if event: blocked.append(len(a))
            a.append(2*int(-42<=t<=-2))
            c.append(2*int(t>0)-int(event))
    return a,c,blocked

def example(batch):
    a,c,events=signal_trace(batch)
    q=backlog(a,c)
    reference=c[:]
    for i in events: reference[i]+=1
    effect=scan(q,1,[2]*len(q))
    extra=2*(sum(q)-sum(backlog(a,reference)))
    assert extra==joint(q,[v-u for u,v in zip(c,reference)],[2]*len(q))
    return {'batch':batch,'vehicle_minutes':extra/60,'end_of_green':q[44::45],
            'most_valuable_slot_vehicle_seconds':max(effect[i] for i in events),
            'sum_individual_vehicle_seconds':sum(effect[i] for i in events)}

if __name__=="__main__":
    print(scan([3,6,0,1,2,3,2,4,3,2,1,0]))
    for x in [1,2,5,10]: print(example(x))
