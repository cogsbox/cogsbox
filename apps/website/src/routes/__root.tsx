import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import css from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Cogsbox | Shape and State" },
      {
        name: "description",
        content:
          "Explore Cogsbox Shape for typed SQLite schemas and State for reactive React updates. Try six interactive TypeScript examples.",
      },
    ],
    links: [
      { rel: "stylesheet", href: css },
      { rel: "icon", type: "image/svg+xml", href: "/cogsbox.svg" },
    ],
  }),
  shellComponent: ({ children }) => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  ),
});
