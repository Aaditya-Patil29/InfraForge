import { createBrowserRouter } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout";

import HomePage from "../pages/HomePage";
import SystemLabPage from "../pages/SystemLabPage";
import DeployFlowPage from "../pages/DeployFlowPage";
import ChallengeLabPage from "../pages/ChallengeLabPage";
import DocumentationPage from "../pages/DocumentationPage";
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
        element: <SystemLabPage />,
      },
      {
        path: "deploy-flow",
        element: <DeployFlowPage />,
      },
      {
        path: "challenge-lab",
        element: <ChallengeLabPage />,
      },
      {
        path: "docs",
        element: <DocumentationPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);