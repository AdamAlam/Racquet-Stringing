import { RequestForm } from "@/components/request-form";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight mb-2">🎾 Racquet Stringing</h1>
        <p className="text-muted-foreground">
          Submit your stringing request below. We&apos;ll confirm your booking shortly.
        </p>
      </div>
      <RequestForm />
    </main>
  );
}
