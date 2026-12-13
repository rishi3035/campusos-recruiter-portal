// AIVI Talent Pool: verified students at partner colleges who have not applied yet.
// Every name, email and phone here is made up and generated from a fixed seed.
import type { College, PoolStudent } from './types'

const FIRST = ['Aditi', 'Rahul', 'Sneha', 'Vivek', 'Kavya', 'Manish', 'Riya', 'Siddharth', 'Nandini', 'Varun', 'Shreya', 'Akash', 'Divya', 'Harsh', 'Komal', 'Nikhil', 'Pallavi', 'Rajat', 'Swati', 'Tushar', 'Anjali', 'Deepak', 'Gauri', 'Kunal', 'Mansi', 'Parth', 'Ritika', 'Saurabh', 'Trisha', 'Yuvraj']
const LAST = ['Agarwal', 'Bhatt', 'Chauhan', 'Dubey', 'Goel', 'Jain', 'Kapoor', 'Mathur', 'Pandey', 'Rastogi', 'Saxena', 'Singh', 'Srivastava', 'Thakur', 'Upadhyay', 'Verma', 'Yadav', 'Dixit', 'Mishra', 'Tripathi']
const BRANCHES = ['CSE', 'CSE', 'CSE', 'IT', 'IT', 'ECE', 'AI-ML', 'ME']
const SKILLS = [['Java', 'Spring Boot', 'SQL'], ['React', 'Node.js', 'TypeScript'], ['Python', 'Django', 'PostgreSQL'], ['Go', 'Kubernetes', 'AWS'], ['C++', 'DSA', 'Linux'], ['Python', 'PyTorch', 'MLOps'], ['Embedded C', 'RTOS', 'Python'], ['Java', 'Kafka', 'Redis']]

function rng(seed: number) {
  let x = seed >>> 0 || 1
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000 }
}

export function makePool(seed: number, colleges: College[], perCollege = 36): PoolStudent[] {
  const r = rng(seed)
  const out: PoolStudent[] = []
  for (const col of colleges.filter(c => c.partner)) {
    const slug = col.id.replace('c-', '')
    for (let i = 0; i < perCollege; i++) {
      const f = FIRST[Math.floor(r() * FIRST.length)], l = LAST[Math.floor(r() * LAST.length)]
      const aes = Math.round(58 + r() * 38)
      const cgpa = +(6.6 + r() * 3.1).toFixed(2)
      const hasTest = r() < 0.55
      out.push({
        id: `p-${slug}-${i}`, name: `${f} ${l}`, roll: `2026${slug.slice(0, 2).toUpperCase()}${String(100 + i)}`,
        branch: BRANCHES[Math.floor(r() * BRANCHES.length)], batch: 2026, collegeId: col.id,
        cgpa, backlogs: r() < 0.12 ? 1 + Math.floor(r() * 2) : 0, aes,
        skills: SKILLS[Math.floor(r() * SKILLS.length)],
        email: `${f.toLowerCase()}.${l.toLowerCase()}${i}@${slug}-demo.ac.in`, phone: `+91 00000 ${String(10000 + i * 37 + slug.length).slice(-5)}`,
        test: hasTest ? { score: Math.max(40, Math.min(99, aes + Math.round(r() * 14 - 6))) } : undefined,
        invitedForRoleIds: [],
      })
    }
  }
  return out
}
