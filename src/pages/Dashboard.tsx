import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Activity, TrendingUp, Plus, LogOut, Heart } from "lucide-react";
import { toast } from "sonner";

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    reports: 0,
    vitals: 0,
    lastUpdate: null as string | null,
  });

  useEffect(() => {
    checkUser();
    fetchStats();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }
    setUser(user);
    setLoading(false);
  };

  const fetchStats = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { count: reportsCount } = await supabase
      .from("medical_reports")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);

    const { count: vitalsCount } = await supabase
      .from("vitals")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);

    const { data: latestReport } = await supabase
      .from("medical_reports")
      .select("created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    setStats({
      reports: reportsCount || 0,
      vitals: vitalsCount || 0,
      lastUpdate: latestReport?.created_at || null,
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    navigate("/auth");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">HealthMate</h1>
              <p className="text-xs text-muted-foreground">Sehat ka Smart Dost</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back!</h2>
          <p className="text-muted-foreground">
            Apni sehat ka khyal rakhein | Take care of your health
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card className="shadow-card hover:shadow-elevated transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <FileText className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.reports}</div>
              <p className="text-xs text-muted-foreground mt-1">Medical reports uploaded</p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-elevated transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Vitals Tracked</CardTitle>
              <Activity className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.vitals}</div>
              <p className="text-xs text-muted-foreground mt-1">Manual entries recorded</p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-elevated transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Last Update</CardTitle>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.lastUpdate ? new Date(stats.lastUpdate).toLocaleDateString() : "—"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Most recent entry</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card 
            className="shadow-card hover:shadow-elevated transition-all cursor-pointer group"
            onClick={() => navigate("/upload")}
          >
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <CardTitle>Upload Report</CardTitle>
              <CardDescription>
                Report upload karein | Upload medical reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Upload Now
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="shadow-card hover:shadow-elevated transition-all cursor-pointer group"
            onClick={() => navigate("/vitals")}
          >
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mb-3 group-hover:bg-secondary/20 transition-colors">
                <Activity className="w-6 h-6 text-secondary" />
              </div>
              <CardTitle>Add Vitals</CardTitle>
              <CardDescription>
                BP, sugar track karein | Track your vitals
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="secondary">
                <Plus className="w-4 h-4 mr-2" />
                Add Entry
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="shadow-card hover:shadow-elevated transition-all cursor-pointer group"
            onClick={() => navigate("/timeline")}
          >
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-accent/50 flex items-center justify-center mb-3 group-hover:bg-accent transition-colors">
                <TrendingUp className="w-6 h-6 text-accent-foreground" />
              </div>
              <CardTitle>View Timeline</CardTitle>
              <CardDescription>
                Apni health history dekhein | View your history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline">
                View All
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
