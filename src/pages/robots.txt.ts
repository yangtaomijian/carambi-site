import policy from '../data/robots.txt?raw';

export const GET = () => new Response(policy, { headers: { 'Content-Type': 'text/plain' } });
