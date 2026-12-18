import { createBrowserRouter } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout";

import HomePage from "../pages/HomePage";
import NotFoundPage from "../pages/NotFoundPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,

    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: "system-lab",
        lazy: async () => ({
          Component: (await import("../pages/SystemLabPage")).default,
        }),
      },
      {
        path: "deploy-flow",
        lazy: async () => ({
          Component: (await import("../pages/DeployFlowPage")).default,
        }),
      },
      {
        path: "challenge-lab",
        lazy: async () => ({
          Component: (await import("../pages/ChallengeLabPage")).default,
        }),
      },
      {
        path: "docs",
        lazy: async () => ({
          Component: (await import("../pages/DocumentationPage")).default,
        }),
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);
