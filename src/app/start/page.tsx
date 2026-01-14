import MainLayout from "@/app/layouts/MainLayout";
import StartWizard from "@/features/onboarding/components/StartWizard";

export default function StartPage() {
  const demoVideoUrl = process.env.DEMO_VIDEO_URL?.trim() || null;

  return (
    <MainLayout>
      <div className="w-full px-4 pb-24 pt-[100px] lg:pr-0">
        <div className="mx-auto w-full max-w-5xl">
          <StartWizard demoVideoUrl={demoVideoUrl} />
        </div>
      </div>
    </MainLayout>
  );
}
