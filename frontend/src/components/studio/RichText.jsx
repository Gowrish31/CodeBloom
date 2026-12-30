// Renders the two marks generated prose may contain: `code` and **bold**.
const RichText = ({ children }) =>
  children.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) => {
    if (/^`[^`]+`$/.test(part)) {
      return <code key={i} className="rounded bg-mist px-1.5 py-0.5 font-mono text-[0.86em] text-stem-dark [overflow-wrap:anywhere]">{part.slice(1, -1)}</code>;
    }
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    return part;
  });

export default RichText;
