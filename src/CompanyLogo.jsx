// Renders the mark as a CSS mask filled with currentColor, so it always matches
// the text it sits beside (including hover colors). Sized in em so it scales
// with that text; the -0.14em offset centers a 1em mark on the cap height.
export default function CompanyLogo({ logo }) {
  if (!logo) return null;
  const mask = `url(${logo.src}) center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      className="inline-block bg-current align-[-0.14em] mr-[0.4em]"
      style={{
        width: `${logo.width / logo.height}em`,
        height: "1em",
        mask,
        WebkitMask: mask,
      }}
    />
  );
}
