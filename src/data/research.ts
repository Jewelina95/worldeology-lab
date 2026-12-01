export const researchDirections = [
  {
    slug: 'cognitive-architecture',
    href: '/research/cognitive-architecture/',
    name: 'Cognitive Architecture',
    tone: 'black',
    summary: 'How AI systems organize reasoning, check their work, and learn from experience.',
    overview: [
      'We study the mechanisms that let AI systems formulate problems, select strategies, and revise their reasoning when new evidence arrives.',
      'Our work explores inference-time control, memory, and reusable cognitive patterns. We test how systems verify intermediate steps, recover from errors, and carry successful strategies into new tasks.'
    ],
    work: [
      { title: 'Cognitive Harness', href: '/blog/cognitive-harness/', summary: 'Recursive verification and cognitive patterns that improve through experience.' },
      { title: 'Cognition-of-Thought', href: '/blog/MetaMind/cognitive-frontier/', summary: 'Monitoring and revising model reasoning during decoding.' },
      { title: 'Confident Decoding', href: 'https://arxiv.org/abs/2606.21906', summary: 'Inference-time control through confident layer decoding.' }
    ]
  },
  {
    slug: 'interactive-intelligence',
    href: '/research/interactive-intelligence/',
    name: 'Interactive Intelligence',
    tone: 'blue',
    summary: 'How AI systems understand people, model changing situations, and shape interactions over time.',
    overview: [
      'We study how AI interprets people’s goals and intentions, updates its understanding as a situation changes, and acts on what it learns.',
      'Our work follows interactions across turns to measure how an assistant responds, when it takes useful initiative, and what consequences its actions produce.'
    ],
    work: [
      { title: 'InteractNet', href: '/InteractNet/', summary: 'Evaluating an AI’s understanding, trajectory, and agency across an interaction.' },
      { title: 'MetaMind', href: '/blog/MetaMind/technical-contribution/', summary: 'Inferring latent mental states through metacognitive multi-agent reasoning.' },
      { title: 'MarioLM', href: '/faculty/zhangxm/projects/mariolm/', summary: 'Interactive world modeling in persistent environments.' }
    ]
  }
] as const;
