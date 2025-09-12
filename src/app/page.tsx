import { LoginForm } from "@/components/auth/login-form";
import { Icons } from "@/components/icons";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Icons.logo className="h-16 w-16 text-primary" />
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground font-headline">
            AgSMS Connect
          </h1>
          <p className="mt-2 text-muted-foreground">
            Welcome back! Sign in to manage your SMS campaigns.
          </p>
        </div>
        <LoginForm />
        <p className="mt-8 px-8 text-center text-sm text-muted-foreground">
          A modern Bulk SMS system for Assemblies of God church.
        </p>
      </div>
    </div>
  );
}
