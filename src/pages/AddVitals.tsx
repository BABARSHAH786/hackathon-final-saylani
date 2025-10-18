import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Activity, Loader2 } from "lucide-react";
import { toast } from "sonner";

const AddVitals = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    readingDate: new Date().toISOString().split("T")[0],
    bpSystolic: "",
    bpDiastolic: "",
    bloodSugar: "",
    weight: "",
    notes: "",
  });

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }
    setUserId(user.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setLoading(true);

    try {
      const { error } = await supabase.from("vitals").insert({
        user_id: userId,
        reading_date: formData.readingDate,
        blood_pressure_systolic: formData.bpSystolic ? parseInt(formData.bpSystolic) : null,
        blood_pressure_diastolic: formData.bpDiastolic ? parseInt(formData.bpDiastolic) : null,
        blood_sugar: formData.bloodSugar ? parseInt(formData.bloodSugar) : null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        notes: formData.notes,
      });

      if (error) throw error;

      toast.success("Vitals saved successfully!", {
        description: "Aapka data save ho gaya!",
      });

      navigate("/timeline");
    } catch (error: any) {
      toast.error("Failed to save vitals", {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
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

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Add Vitals</h1>
          <p className="text-muted-foreground">
            Apne vitals manually enter karein | Manually track your health metrics
          </p>
        </div>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle>Health Readings</CardTitle>
            <CardDescription>
              BP, sugar aur weight enter karein | Enter your vital measurements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="readingDate">Reading Date</Label>
                <Input
                  id="readingDate"
                  type="date"
                  value={formData.readingDate}
                  onChange={(e) => setFormData({ ...formData, readingDate: e.target.value })}
                  required
                />
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="bpSystolic">Blood Pressure - Systolic</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="bpSystolic"
                      type="number"
                      placeholder="120"
                      value={formData.bpSystolic}
                      onChange={(e) => setFormData({ ...formData, bpSystolic: e.target.value })}
                    />
                    <span className="text-muted-foreground">mmHg</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bpDiastolic">Blood Pressure - Diastolic</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="bpDiastolic"
                      type="number"
                      placeholder="80"
                      value={formData.bpDiastolic}
                      onChange={(e) => setFormData({ ...formData, bpDiastolic: e.target.value })}
                    />
                    <span className="text-muted-foreground">mmHg</span>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="bloodSugar">Blood Sugar</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="bloodSugar"
                      type="number"
                      placeholder="95"
                      value={formData.bloodSugar}
                      onChange={(e) => setFormData({ ...formData, bloodSugar: e.target.value })}
                    />
                    <span className="text-muted-foreground">mg/dL</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weight">Weight</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="weight"
                      type="number"
                      step="0.1"
                      placeholder="70.5"
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    />
                    <span className="text-muted-foreground">kg</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Kuch aur batana hai? | Any additional notes?"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={4}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Activity className="mr-2 h-4 w-4" />
                    Save Vitals
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AddVitals;
