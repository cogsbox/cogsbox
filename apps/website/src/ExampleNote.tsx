export function ExampleNote({ children }: { children: string }) {
  return (
    <p>
      {children
        .split("`")
        .map((part, index) => (index % 2 ? <code key={index}>{part}</code> : part))}
    </p>
  );
}
