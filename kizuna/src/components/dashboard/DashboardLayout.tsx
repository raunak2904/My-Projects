
import type { ReactNode } from "react";
import DashboardSidebar from "./DashboardSidebar";
import MobileNavigation from "./MobileNavigation";
import DashboardHeader from "./DashboardHeader";
import DashboardRightSidebar from "./DashboardRightSidebar";

type DashboardLayoutProps = {
  children: ReactNode;
};

function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div
      className="kizuna-dashboard-layout min-h-screen transition-colors duration-300"
      style={{
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <style>{`
        @media (max-width: 639px) {
          .kizuna-dashboard-layout .dashboard-content-grid {
            padding: 15px 12px 108px;
            gap: 18px;
          }

          .kizuna-dashboard-layout main {
            min-width: 0;
            width: 100%;
          }
        }

        @media (min-width: 640px) and (max-width: 1023px) {
          .kizuna-dashboard-layout .dashboard-content-grid {
            padding-bottom: 108px;
          }
        }
      `}</style>

      <div className="mx-auto flex min-h-screen w-full max-w-[1800px]">
        {/* Desktop left navigation */}
        <div className="hidden shrink-0 lg:block">
          <DashboardSidebar />
        </div>

        {/* Main dashboard */}
        <div className="min-w-0 flex-1">
          <DashboardHeader />

          <div className="mx-auto w-full max-w-[1500px]">
            <div className="dashboard-content-grid grid grid-cols-1 gap-6 px-4 py-6 pb-24 sm:px-6 lg:pb-8 xl:grid-cols-[minmax(0,1fr)_320px]">
              {/* Central feed */}
              <main className="min-w-0">
                {children}
              </main>

              {/* Right sidebar */}
              <div className="hidden min-w-0 xl:block">
                <DashboardRightSidebar />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <MobileNavigation />
    </div>
  );
}

export default DashboardLayout;
