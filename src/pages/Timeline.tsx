import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, Activity, Calendar, Heart } from "lucide-react";
import { format } from "date-fns";

interface TimelineItem {
  id: string;
  type: "report" | "vitals";
  date: string;
  title?: string;
  reportType?: string;
  data?: any;
}

const Timeline = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUserAndFetchData();
  }, []);

  const checkUserAndFetchData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    await fetchTimelineData(user.id);
  };

  const fetchTimelineData = async (userId: string) => {
    try {
      const { data: reports } = await supabase
        .from("medical_reports")
        .select("*")
        .eq("user_id", userId)
        .order("report_date", { ascending: false });

      const { data: vitals } = await supabase
        .from("vitals")
        .select("*")
        .eq("user_id", userId)
        .order("reading_date", { ascending: false });

      const timelineItems: TimelineItem[] = [
        ...(reports || []).map((r) => ({
          id: r.id,
          type: "report" as const,
          date: r.report_date,
          title: r.title,
          reportType: r.report_type,
          data: r,
        })),
        ...(vitals || []).map((v) => ({
          id: v.id,
          type: "vitals" as const,
          date: v.reading_date,
          data: v,
        })),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setItems(timelineItems);
    } catch (error) {
      console.error("Error fetching timeline:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatReportType = (type: string) => {
    return type.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Health Timeline</h1>
          <p className="text-muted-foreground">
            Apni puri health history | Your complete health history
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-pulse text-primary">Loading timeline...</div>
          </div>
        ) : items.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="py-12 text-center">
              <Heart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                Abhi koi data nahi hai | No health records yet
              </p>
              <div className="flex gap-4 justify-center">
                <Button onClick={() => navigate("/upload")}>
                  Upload Report
                </Button>
                <Button variant="secondary" onClick={() => navigate("/vitals")}>
                  Add Vitals
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <Card 
                key={item.id} 
                className="shadow-card hover:shadow-elevated transition-all cursor-pointer"
                onClick={() => item.type === "report" && navigate(`/report/${item.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        item.type === "report" 
                          ? "bg-primary/10" 
                          : "bg-secondary/10"
                      }`}>
                        {item.type === "report" ? (
                          <FileText className="w-5 h-5 text-primary" />
                        ) : (
                          <Activity className="w-5 h-5 text-secondary" />
                        )}
                      </div>
                      <div>
                        <CardTitle className="text-lg">
                          {item.type === "report" ? item.title : "Vitals Reading"}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="w-3 h-3 text-muted-foreground" />
                          <CardDescription>
                            {format(new Date(item.date), "MMMM d, yyyy")}
                          </CardDescription>
                        </div>
                      </div>
                    </div>
                    {item.type === "report" && item.reportType && (
                      <Badge variant="secondary">
                        {formatReportType(item.reportType)}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                {item.type === "vitals" && item.data && (
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      {item.data.blood_pressure_systolic && (
                        <div>
                          <p className="text-muted-foreground">Blood Pressure</p>
                          <p className="font-medium">
                            {item.data.blood_pressure_systolic}/{item.data.blood_pressure_diastolic} mmHg
                          </p>
                        </div>
                      )}
                      {item.data.blood_sugar && (
                        <div>
                          <p className="text-muted-foreground">Blood Sugar</p>
                          <p className="font-medium">{item.data.blood_sugar} mg/dL</p>
                        </div>
                      )}
                      {item.data.weight && (
                        <div>
                          <p className="text-muted-foreground">Weight</p>
                          <p className="font-medium">{item.data.weight} kg</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Timeline;
