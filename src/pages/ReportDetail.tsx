import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, FileText, Loader2, Languages } from "lucide-react";
import { format } from "date-fns";

interface Report {
  id: string;
  title: string;
  report_type: string;
  report_date: string;
  file_url: string;
  notes: string;
}

interface AIInsight {
  summary_english: string;
  summary_urdu: string;
  abnormal_values: any[];
  doctor_questions: string[];
  food_suggestions: any;
  home_remedies: string;
}

const ReportDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState<Report | null>(null);
  const [insight, setInsight] = useState<AIInsight | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<"en" | "ur">("en");

  useEffect(() => {
    fetchReportDetails();
  }, [id]);

  const fetchReportDetails = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: reportData, error: reportError } = await supabase
        .from("medical_reports")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();

      if (reportError) throw reportError;
      setReport(reportData);

      const { data: insightData } = await supabase
        .from("ai_insights")
        .select("*")
        .eq("report_id", id)
        .single();

      if (insightData) {
        setInsight({
          summary_english: insightData.summary_english,
          summary_urdu: insightData.summary_urdu,
          abnormal_values: Array.isArray(insightData.abnormal_values) ? insightData.abnormal_values : [],
          doctor_questions: Array.isArray(insightData.doctor_questions) ? insightData.doctor_questions.map(String) : [],
          food_suggestions: insightData.food_suggestions,
          home_remedies: insightData.home_remedies,
        });
      }
    } catch (error) {
      console.error("Error fetching report:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Report not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate("/timeline")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Timeline
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="shadow-elevated mb-6">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl mb-2">{report.title}</CardTitle>
                <CardDescription>
                  {format(new Date(report.report_date), "MMMM d, yyyy")}
                </CardDescription>
              </div>
              <Badge>{report.report_type.split("_").join(" ").toUpperCase()}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {report.notes && (
              <p className="text-muted-foreground mb-4">{report.notes}</p>
            )}
            <Button variant="outline" asChild>
              <a href={report.file_url} target="_blank" rel="noopener noreferrer">
                <FileText className="w-4 h-4 mr-2" />
                View Original Report
              </a>
            </Button>
          </CardContent>
        </Card>

        {insight ? (
          <Card className="shadow-elevated">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>AI Analysis</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLanguage(language === "en" ? "ur" : "en")}
                >
                  <Languages className="w-4 h-4 mr-2" />
                  {language === "en" ? "Read in Urdu" : "Read in English"}
                </Button>
              </div>
              <CardDescription>
                {language === "en" 
                  ? "AI-powered summary and recommendations" 
                  : "AI se samajh aur mashware"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="summary">Summary</TabsTrigger>
                  <TabsTrigger value="questions">Questions</TabsTrigger>
                  <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="space-y-4">
                  <div className="p-4 bg-accent/50 rounded-lg">
                    <p className="whitespace-pre-wrap">
                      {language === "en" ? insight.summary_english : insight.summary_urdu}
                    </p>
                  </div>
                  {insight.abnormal_values && insight.abnormal_values.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">Abnormal Values</h3>
                      <div className="space-y-2">
                        {insight.abnormal_values.map((value: any, index: number) => (
                          <div key={index} className="p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                            <p className="font-medium">{value.name}</p>
                            <p className="text-sm text-muted-foreground">{value.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="questions" className="space-y-3">
                  {insight.doctor_questions && insight.doctor_questions.length > 0 ? (
                    insight.doctor_questions.map((question: string, index: number) => (
                      <div key={index} className="p-4 bg-card border rounded-lg">
                        <p>{question}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground">No questions generated</p>
                  )}
                </TabsContent>

                <TabsContent value="suggestions" className="space-y-4">
                  {insight.food_suggestions && (
                    <div>
                      <h3 className="font-semibold mb-2">Food Suggestions</h3>
                      <div className="p-4 bg-secondary/10 rounded-lg">
                        <p className="whitespace-pre-wrap">{JSON.stringify(insight.food_suggestions, null, 2)}</p>
                      </div>
                    </div>
                  )}
                  {insight.home_remedies && (
                    <div>
                      <h3 className="font-semibold mb-2">Home Remedies</h3>
                      <div className="p-4 bg-accent/50 rounded-lg">
                        <p className="whitespace-pre-wrap">{insight.home_remedies}</p>
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Disclaimer:</strong> {language === "en" 
                    ? "This AI analysis is for informational purposes only. Always consult your doctor before making any medical decisions."
                    : "Yeh AI analysis sirf samajhne ke liye hai. Koi bhi medical faisla karne se pehle apne doctor se zaroor mashwara karein."}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-card">
            <CardContent className="py-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">
                AI analysis in progress... | AI tahleel ho rahi hai...
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default ReportDetail;
