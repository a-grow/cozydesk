// The two little signs on a sticker: gold = you can play with it, green = it moves. Drawn, so they look the same and
// are easy to see in every world and on every device (the ✨ emoji was too pale on Kawaii, Andy 12-30).
export default function Badge({ kind, big, ...rest }) {
  return (
    <i className={`cd-sign cd-sign-${kind}${big ? ' cd-sign-big' : ''}`} aria-hidden="true" {...rest}>
      <svg viewBox="0 0 24 24">{kind === 'live'
        ? <><path d="M10 4.2c.9 4.4 2.4 5.9 6.8 6.8-4.4.9-5.9 2.4-6.8 6.8-.9-4.4-2.4-5.9-6.8-6.8 4.4-.9 5.9-2.4 6.8-6.8Z" /><path d="M17.8 13.8c.5 2.1 1.2 2.8 3.2 3.2-2 .4-2.7 1.1-3.2 3.2-.5-2.1-1.2-2.8-3.2-3.2 2-.4 2.7-1.1 3.2-3.2Z" /></>
        : <path d="M8.6 6.2v11.6c0 .8.8 1.2 1.5.8l8.9-5.8c.6-.4.6-1.2 0-1.6l-8.9-5.8c-.7-.4-1.5 0-1.5.8Z" />}</svg>
    </i>
  );
}
