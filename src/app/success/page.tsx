import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function SuccessPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="text-5xl mb-4">✅</div>
          <CardTitle className="text-2xl">Request Submitted!</CardTitle>
          <CardDescription className="text-base mt-2">
            Thanks for your stringing request. We&apos;ll be in touch soon to confirm the details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/">Submit Another Request</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
