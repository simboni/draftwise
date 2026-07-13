import { StudioForm } from "./StudioForm";

export default function StudioPage() {
  return (
    <div>
      <h1 style={{ fontSize: 26, marginBottom: 4 }}>Writing Studio</h1>
      <p style={{ opacity: 0.75, marginTop: 0, lineHeight: 1.5 }}>
        Coaching that improves <em>your own</em> work. Draftwise gives you
        structure, feedback, and citation help — it won&apos;t write a finished
        assignment for you.
      </p>
      <div style={{ marginTop: 20 }}>
        <StudioForm />
      </div>
    </div>
  );
}
