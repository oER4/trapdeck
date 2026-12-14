import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { RootLayout } from "./routes/RootLayout.tsx";
import { Dashboard } from "./routes/Dashboard.tsx";
const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "bookmark", element: <p>Bookmark</p> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
