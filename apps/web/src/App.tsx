import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { RootLayout } from "./routes/RootLayout.tsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <p>Dashboard</p> },
      { path: "bookmark", element: <p>Bookmark</p> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
