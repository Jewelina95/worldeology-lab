import unittest,random,math
from itertools import product
from civility_profile import *

def brute(h,m):
    candidates=[v for i,v in enumerate(h) if i==m]
    for i,a in enumerate(h):
        for j,b in enumerate(h):
            if i<m<j:
                candidates.append(((j-m)*a+(m-i)*b)/(j-i))
    return min(candidates),max(candidates)

class Test(unittest.TestCase):
    def test_hulls(self):
        rng=random.Random(22)
        for n in range(1,15):
            for _ in range(26):
                h=[rng.randint(-100,100)/8 for i in range(n+1)]
                for i in range(n*2+1):
                    m=i/2
                    for (a,q),b in zip(bounds(h,m/n),brute(h,m)):
                        self.assertAlmostEqual(a,b)
                        self.assertAlmostEqual(m,sum(k*v for k,v in q.items()))
                        self.assertAlmostEqual(a,predict(h,q))
                        self.assertLessEqual(len(q),2)
    def test_inverse(self):
        for h in product([-1,0,2],repeat=5):
            for m in range(5):
                for edge in brute(h,m):
                    if edge==h[m]:continue
                    for alpha in (.25,.5,1):
                        y=h[m]*(1-alpha)+alpha*edge
                        rho,q=inverse(h,m,y)
                        self.assertAlmostEqual(alpha,rho)
                        self.assertAlmostEqual(1-q[m],rho)
                        self.assertAlmostEqual(predict(h,q),y)
                        self.assertAlmostEqual(m,sum(k*v for k,v in q.items()))
    def test_analytic(self):
        for n in range(1,15):
            for p in (0,.01,.5,.61,.99,1):
                self.assertAlmostEqual(independent([0]*n+[1],p),p**n)
                self.assertAlmostEqual(independent([0]+[1]*n,p),1-(1-p)**n)
                self.assertAlmostEqual(independent(list(range(n+1)),p),n*p)
    def test_profile(self):
        self.assertEqual(profile([1,2,4,8]),[1,3,8])
        self.assertEqual(estimate(6,lambda s,u:s.bit_count(),20),list(range(7)))
        self.assertEqual(effects([0,1,4,9]),([1,3,5],[2,2]))
    def test_marginal(self):
        rng=random.Random(171)
        for n in range(2,10):
            f=[rng.random() for _ in range(2**n)]
            h=profile(f)
            for p in (.2,.45,.5,.85):
                direct=sum(v*p**i.bit_count()*(1-p)**(n-i.bit_count()) for i,v in enumerate(f))
                self.assertAlmostEqual(independent(h,p),direct)
    def test_empty_and_infeasible(self):
        with self.assertRaises(ValueError):inverse([1,1,1],1,2)
        with self.assertRaises(ValueError):inverse([1,2,1],1,0)
        with self.assertRaises(ValueError):profile([1,2,3])
    def test_policy_gradient(self):
        def reward(i,m):
            return int(m==15)-.25*((m>>i)&1)
        payoff=lambda m:sum(reward(i,m) for i in range(4))
        self.assertEqual(sum(reward(0,m+1)-reward(0,m) for m in range(0,16,2))/8,-.125)
        self.assertEqual(sum(payoff(m+1)-payoff(m) for m in range(0,16,2))/8,.25)
    def test_derivative(self):
        rng=random.Random(431)
        for n in range(1,10):
            for p in (0,.15,.45,1):
                h=[rng.random() for _ in range(n+1)]
                exact=sum(comb(n,k)*h[k]*(
                    (k*p**(k-1)*(1-p)**(n-k) if k else 0)
                    - ((n-k)*p**k*(1-p)**(n-k-1) if k<n else 0)
                    ) for k in range(n+1))
                self.assertAlmostEqual(common_slope(h,p),exact)
    def test_unrestricted(self):
        rng=random.Random(342)
        for n in range(1,7):
            f=[rng.uniform(-3,5) for _ in range(2**n)]
            for m in [k/2 for k in range(2*n+1)]:
                candidates=[v for i,v in enumerate(f) if i.bit_count()==m]
                for a,v in enumerate(f):
                    for b,w in enumerate(f):
                        i,j=a.bit_count(),b.bit_count()
                        if i<m<j:candidates.append(((j-m)*v+(m-i)*w)/(j-i))
                for (y,q),target in zip(unrestricted(f,m/n),(min(candidates),max(candidates))):
                    self.assertAlmostEqual(y,target)
                    self.assertAlmostEqual(y,predict(f,q))
                    self.assertAlmostEqual(m,sum(k.bit_count()*v for k,v in q.items()))
if __name__=='__main__':unittest.main()
