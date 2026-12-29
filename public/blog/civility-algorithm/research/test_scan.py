"""Direct tests, including ties, arbitrary weights, starting backlog and open queues."""
from civility_scan import scan, joint, replay, backlog, example, signal_trace
from itertools import product
from random import Random
import unittest

class ScanTests(unittest.TestCase):
    def test_short_paths(self):
        for n in range(6):
            for d in product(range(-2,3), repeat=n):
                a=[max(0,x) for x in d]; c=[max(0,-x) for x in d]
                q=backlog(a,c)
                for b in (0,1,2,4):
                    self.assertEqual(scan(q,b),replay(a,c,b))
    def test_weighted(self):
        rand=Random(725)
        for _ in range(2000):
            n=rand.randrange(1,31)
            a=[rand.randrange(9) for _ in range(n)]
            c=[rand.randrange(12) for _ in range(n)]
            w=[rand.randrange(1,30) for _ in a]
            b=rand.randrange(12); q0=rand.randrange(12)
            self.assertEqual(scan(backlog(a,c,q0),b,w),replay(a,c,b,w,q0))
    def test_equivalence(self):
        for b in range(1,4):
            out={}
            for q in product(range(5),repeat=5):
                key=tuple(min(b,v) for v in q)
                self.assertEqual(out.setdefault(tuple(scan(q,b)),key),key)
            self.assertEqual(len(out),(b+1)**5)
    def test_signals(self):
        for b,t in zip((1,2,5,10),(32,62,152,302)):
            a,c,events=signal_trace(b)
            self.assertEqual(example(b)['vehicle_minutes'],t)
            self.assertEqual(sum(a),840)
            self.assertEqual(len(events),40)
            self.assertEqual(scan(backlog(a,c),1,[2]*900),replay(a,c,1,[2]*900))
    def test_joint(self):
        rng=Random(726)
        for _ in range(2000):
            n=rng.randrange(1,24)
            a=[rng.randrange(7) for _ in range(n)]
            c=[rng.randrange(8) for _ in range(n)]
            q=backlog(a,c)
            w=[rng.randrange(1,13) for _ in range(n)]
            r=[rng.randrange(3) for _ in range(n)]
            r2=[v+rng.randrange(3) for v in r]
            q2=backlog(a,[v+u for v,u in zip(c,r2)])
            self.assertEqual(joint(q,r2,w),sum((x-y)*t for x,y,t in zip(q,q2,w)))
            one=rng.randrange(n)
            def delta(schedule):
                more=schedule[:]
                more[one]+=1
                return joint(q,more,w)-joint(q,schedule,w)
            self.assertGreaterEqual(delta(r),delta(r2))
        self.assertEqual(example(10)['sum_individual_vehicle_seconds'],872*60)
    def test_bad_input(self):
        for q,b,w in [([1],1,[0]),([2],1,[]),([0],-1,[1]),([-1],2,[1])]:
            with self.assertRaises(ValueError): scan(q,b,w)

if __name__=='__main__': unittest.main()
