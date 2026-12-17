import { album, type Score } from '../../data/album';
import { soundtrack } from '../../music/render.mjs';
export const prerender = true;
export async function getStaticPaths() {
  return (await album()).filter(s=>s.generated).map(s=>({params:{id:s.hash}, props:{s}}));
}
export function GET({props}:{props:{s:Score}}){
  return new Response(new Uint8Array(soundtrack(props.s)),{headers:{'Content-Type':'audio/mpeg'}});
}
