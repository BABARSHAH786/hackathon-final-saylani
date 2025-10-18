import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { reportId, fileUrl } = await req.json();
    
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableApiKey) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log("Analyzing report:", reportId);

    // Call Gemini to analyze the report
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a medical report analyzer. Analyze the provided medical report and provide:
1. A detailed summary in English
2. A summary in Roman Urdu (simple, conversational)
3. List of abnormal values with explanations
4. 3-5 questions to ask the doctor
5. Food suggestions (foods to eat and avoid)
6. Simple home remedies if applicable

Format your response as JSON with these keys:
{
  "summary_english": "...",
  "summary_urdu": "...",
  "abnormal_values": [{"name": "...", "description": "..."}],
  "doctor_questions": ["..."],
  "food_suggestions": {"eat": ["..."], "avoid": ["..."]},
  "home_remedies": "..."
}`
          },
          {
            role: "user",
            content: `Please analyze this medical report from the URL: ${fileUrl}. Provide insights in both English and Roman Urdu.`
          }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI analysis failed: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices[0].message.content;
    
    // Try to parse JSON from the response
    let analysis;
    try {
      analysis = JSON.parse(content);
    } catch (e) {
      // If not valid JSON, create a structured response
      analysis = {
        summary_english: content,
        summary_urdu: "AI ne report ka tahleel kiya hai. Apne doctor se baat karein.",
        abnormal_values: [],
        doctor_questions: [
          "Is mein kya measures zaruri hain?",
          "Kya mujhe kisi specialist se milna chahiye?",
          "Aage ka treatment plan kya hai?"
        ],
        food_suggestions: {
          eat: ["Fresh fruits", "Vegetables", "Whole grains"],
          avoid: ["Processed foods", "Excessive sugar", "High sodium foods"]
        },
        home_remedies: "Regular exercise aur healthy diet follow karein. Proper sleep zaruri hai."
      };
    }

    // Get user_id from report
    const { data: report } = await supabase
      .from("medical_reports")
      .select("user_id")
      .eq("id", reportId)
      .single();

    if (!report) {
      throw new Error("Report not found");
    }

    // Save AI insights to database
    const { error: insertError } = await supabase
      .from("ai_insights")
      .insert({
        report_id: reportId,
        user_id: report.user_id,
        summary_english: analysis.summary_english,
        summary_urdu: analysis.summary_urdu,
        abnormal_values: analysis.abnormal_values || [],
        doctor_questions: analysis.doctor_questions || [],
        food_suggestions: analysis.food_suggestions || {},
        home_remedies: analysis.home_remedies || "",
      });

    if (insertError) {
      console.error("Error saving insights:", insertError);
      throw insertError;
    }

    console.log("Successfully analyzed report:", reportId);

    return new Response(
      JSON.stringify({ success: true, analysis }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in analyze-report function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
