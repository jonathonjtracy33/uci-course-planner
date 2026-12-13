import { Intro } from "@/app/components/intro";
import { getMajors } from "@/lib/data";

export default async function Home() {
  const majors = await getMajors();
  return (
    <div className="mx-auto max-w-5xl">
      <Intro majorNames={Object.fromEntries(majors.map((m) => [m.id, m.name]))} />
    </div>
  );
}
