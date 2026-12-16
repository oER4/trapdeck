import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { RootLayout } from "./routes/RootLayout.tsx";
import { Dashboard } from "./routes/Dashboard.tsx";
import { Tag } from "./routes/Tag.tsx";
import { Deck } from "./routes/Decks.tsx";
import { Bookmark } from "./routes/Bookmark.tsx";
import { Slide } from "./routes/Slide.tsx";
import { NotFound } from "./components/NotFound.tsx";
import { Upload } from "./routes/Upload.tsx";
const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "tags/:tag", element: <Tag /> },
      { path: "decks/:user", element: <Deck /> },
      { path: "bookmark", element: <Bookmark /> },
      { path: "slide/:id", Component: Slide },
      { path: "*", Component: NotFound },
      { path: "upload", Component: Upload },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
