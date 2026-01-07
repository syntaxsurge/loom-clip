import { Suspense } from "react";
import ProjectsClient from "./ProjectsClient";

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading projects...
        </div>
      }
    >
      <ProjectsClient />
    </Suspense>
  );
}
