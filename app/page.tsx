import { Header } from "@/components/Header";
import { TimerPlaceholder } from "@/components/TimerPlaceholder";

export default function Home() {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="flex flex-1 items-center focus:outline-none justify-center px-4 py-12 sm:px-6">
        <TimerPlaceholder />
      </main>
    </>
  );
}
