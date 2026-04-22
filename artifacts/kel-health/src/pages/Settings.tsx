import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogOut, User } from "lucide-react";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold text-navy">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account preferences.</p>
      </div>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5 text-teal" /> Account</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Name</Label>
              <Input defaultValue={user?.name} disabled />
            </div>
            <div>
              <Label>Email</Label>
              <Input defaultValue={user?.email} disabled />
            </div>
          </div>
          <div>
            <Label>Role</Label>
            <Input value={user?.role ?? ""} disabled className="capitalize" />
          </div>
          <div className="pt-2">
            <Button variant="outline" onClick={logout} className="text-destructive border-destructive/30 hover:bg-destructive/10">
              <LogOut className="h-4 w-4 mr-2" /> Sign out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
