/**
 * Gemini AI Service
 * Uses Google Gemini 2.5 Flash model to analyze subject performance
 * Provides: Strong areas, Weak areas, and Improvement plans
 */

// Types
export interface SubjectPerformance {
  name: string;
  averageMark: number;
  totalMarks: number;
  totalAttempts: number;
  lessonsCompleted: number;
  totalLessons: number;
  weakAreas: string[];
  strongAreas: string[];
  percentage: number;
}

export interface AIAnalysis {
  subject: string;
  strongAreas: string[];
  weakAreas: string[];
  improvementPlan: string[];
  recommendations: string;
  nextSteps: string;
  estimatedImprovement: string;
}

// Store API key globally
let GEMINI_API_KEY = 'AIzaSyD3XE8urF-HOpxi8w1qTpt15nKS3nNEHkQ';

/**
 * Validate Gemini API Key Format
 */
export const validateAPIKeyFormat = (apiKey: string): { valid: boolean; message: string } => {
  if (!apiKey) {
    return { 
      valid: false, 
      message: '❌ API Key is empty. Please set your API key in App.tsx' 
    };
  }

  // Check if it starts with 'AIza'
  if (!apiKey.startsWith('AIza')) {
    return { 
      valid: false, 
      message: '❌ Invalid format: API Key should start with "AIza"' 
    };
  }

  // Check length (usually 39 characters)
  if (apiKey.length < 30) {
    return { 
      valid: false, 
      message: `❌ API Key too short (${apiKey.length} chars). Should be ~39 characters.` 
    };
  }

  if (apiKey.length > 50) {
    return { 
      valid: false, 
      message: `❌ API Key too long (${apiKey.length} chars). Should be ~39 characters.` 
    };
  }

  // Check for invalid characters (API keys should be alphanumeric with some special chars)
  if (!/^[A-Za-z0-9_-]+$/.test(apiKey)) {
    return { 
      valid: false, 
      message: '❌ API Key contains invalid characters. Should only contain letters, numbers, underscores, and hyphens.' 
    };
  }

  return { 
    valid: true, 
    message: '✅ API Key format is valid!' 
  };
};

/**
 * Test API Key by making a simple request
 */
export const testAPIKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    // First validate format
    const formatValidation = validateAPIKeyFormat(apiKey);
    if (!formatValidation.valid) {
      return formatValidation;
    }

    console.log('🔍 Testing API Key validity with Gemini...');

    // Make a simple test request
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Say "OK" to confirm API is working.',
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 10,
          },
        }),
      }
    );

    if (response.ok) {
      const data = await response.json();
      if (data.candidates && data.candidates[0]) {
        console.log('✅ API Key is valid and working!');
        return { 
          valid: true, 
          message: '✅ API Key is valid and API is responding correctly!' 
        };
      }
      return { 
        valid: false, 
        message: '❌ Unexpected API response format' 
      };
    } else if (response.status === 401) {
      console.error('🔴 API Key authentication failed');
      return { 
        valid: false, 
        message: '❌ API Key is invalid or expired. Get a new key from https://makersuite.google.com/app/apikey' 
      };
    } else if (response.status === 400) {
      const errorData = await response.json();
      console.error('API Error:', errorData);
      return { 
        valid: false, 
        message: `❌ API Error: ${errorData.error?.message || 'Bad request'}` 
      };
    } else if (response.status === 429) {
      return { 
        valid: false, 
        message: '❌ Rate limit exceeded. Wait a moment and try again.' 
      };
    } else {
      const errorText = await response.text();
      return { 
        valid: false, 
        message: `❌ API Error (${response.status}): ${errorText}` 
      };
    }
  } catch (error) {
    console.error('API test error:', error);
    return { 
      valid: false, 
      message: `❌ Network error: ${error instanceof Error ? error.message : 'Could not connect to API'}` 
    };
  }
};

/**
 * Set Gemini API Key
 */
export const setGeminiAPIKey = (apiKey: string): void => {
  // Validate before setting
  const validation = validateAPIKeyFormat(apiKey);
  console.log(validation.message);
  
  GEMINI_API_KEY = apiKey;
};

/**
 * Get Gemini API Key
 */
export const getGeminiAPIKey = (): string => {
  return GEMINI_API_KEY;
};

/**
 * Analyze subject performance using Gemini 2.5 Flash AI
 * @param subjectData - Subject performance data
 * @returns AI analysis with recommendations
 */
export const analyzeSubjectWithAI = async (
  subjectData: SubjectPerformance
): Promise<AIAnalysis> => {
  try {
    const apiKey = getGeminiAPIKey();

    if (!apiKey) {
      throw new Error('Gemini API key not configured. Please set your API key in App.tsx');
    }

    const prompt = `Analyze student's ${subjectData.name} performance (${subjectData.averageMark}% avg, ${subjectData.lessonsCompleted}/${subjectData.totalLessons} lessons).

Return ONLY this JSON (no markdown):
{
  "strongAreas": ["area1", "area2"],
  "weakAreas": ["area1", "area2"],
  "improvementPlan": ["step1", "step2", "step3"],
  "recommendations": "Key recommendations",
  "nextSteps": "Next actions",
  "estimatedImprovement": "Timeline"
}`;

    console.log('🤖 Sending request to Gemini API...');
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('🔴 API Error Response:', response.status, errorText);
      throw new Error(`Gemini API error: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('✅ API Response received:', JSON.stringify(data, null, 2));

    // Check if response contains an error
    if (data.error) {
      console.error('❌ API Error in response:', data.error);
      throw new Error(`Gemini API Error: ${data.error.message || JSON.stringify(data.error)}`);
    }

    // Extract text from response - handle multiple response formats
    let aiResponse = '';
    
    if (data.candidates && data.candidates.length > 0 && data.candidates[0]) {
      const candidate = data.candidates[0];
      
      // Check for MAX_TOKENS finish reason - this indicates response was cut off
      if (candidate.finishReason === 'MAX_TOKENS') {
        console.warn('⚠️ Response was cut off due to token limit. Try increasing maxOutputTokens or simplifying the prompt.');
      }
      
      // Try standard format with content
      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0 && candidate.content.parts[0] && candidate.content.parts[0].text) {
        aiResponse = candidate.content.parts[0].text;
        console.log('✅ Extracted from: candidate.content.parts[0].text');
      }
      // Try direct text field
      else if (candidate.text) {
        aiResponse = candidate.text;
        console.log('✅ Extracted from: candidate.text');
      }
      // Try parts directly
      else if (candidate.parts && candidate.parts.length > 0 && candidate.parts[0] && candidate.parts[0].text) {
        aiResponse = candidate.parts[0].text;
        console.log('✅ Extracted from: candidate.parts[0].text');
      }
      // Check for finishReason without text
      else if (candidate.finishReason) {
        console.error('❌ Got finishReason but no text:', candidate.finishReason);
        console.error('Full candidate:', JSON.stringify(candidate, null, 2));
        throw new Error(`API returned no content (finish reason: ${candidate.finishReason}). Try with a simpler prompt.`);
      }
    } else {
      console.error('❌ No candidates in response');
      console.error('Full response:', JSON.stringify(data, null, 2));
      throw new Error('No candidates in API response. This may indicate an API error or rate limiting.');
    }

    // Check if we got a response
    if (!aiResponse || aiResponse.trim() === '') {
      console.error('❌ Invalid Gemini API response structure - could not extract text:', data);
      throw new Error('Invalid response from Gemini API - No text content found. The API may have rejected the request.');
    }

    if (!aiResponse) {
      throw new Error('Empty response from Gemini API');
    }

    // Clean response - remove markdown formatting if present
    let jsonText = aiResponse
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .replace(/^\s*```\s*/g, '')
      .replace(/\s*```\s*$/g, '')
      .trim();

    // Extract JSON if wrapped in other text
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }

    let analysisData;
    try {
      analysisData = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON response:', jsonText);
      console.error('❌ Original response:', aiResponse);
      throw new Error(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`);
    }

    return {
      subject: subjectData.name,
      strongAreas: analysisData.strongAreas || [],
      weakAreas: analysisData.weakAreas || [],
      improvementPlan: analysisData.improvementPlan || [],
      recommendations: analysisData.recommendations || '',
      nextSteps: analysisData.nextSteps || '',
      estimatedImprovement: analysisData.estimatedImprovement || '',
    };
  } catch (error) {
    console.error('❌ Error analyzing subject with Gemini AI:', error);
    throw new Error(
      `Failed to analyze subject: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

/**
 * Generate personalized study plan
 */
export const generateStudyPlanWithAI = async (
  subjects: SubjectPerformance[]
): Promise<string> => {
  try {
    const apiKey = getGeminiAPIKey();

    if (!apiKey) {
      throw new Error('Gemini API key not configured');
    }

    const subjectsInfo = subjects
      .map((s) => `${s.name}: ${s.averageMark}%`)
      .join(', ');

    const prompt = `Create brief weekly study plan for: ${subjectsInfo}

Format as simple bullet points only. Focus on weak areas first.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 2048,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    const data = await response.json();

    // Extract text from response - handle multiple response formats
    let planText = '';
    
    if (data.candidates && data.candidates[0]) {
      const candidate = data.candidates[0];
      
      // Try standard format
      if (candidate.content && candidate.content.parts && candidate.content.parts[0] && candidate.content.parts[0].text) {
        planText = candidate.content.parts[0].text;
      }
      // Try alternative format
      else if (candidate.text) {
        planText = candidate.text;
      }
      // Try parts directly
      else if (candidate.parts && candidate.parts[0] && candidate.parts[0].text) {
        planText = candidate.parts[0].text;
      }
    }

    if (!planText) {
      console.error('Invalid Gemini API response structure:', data);
      throw new Error('Invalid response from Gemini API - unexpected response format');
    }

    return planText;
  } catch (error) {
    console.error('Error generating study plan:', error);
    throw new Error(
      `Failed to generate study plan: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

/**
 * Get study tips for a subject
 */
export const getStudyTipsWithAI = async (
  subject: string,
  weakAreas: string[]
): Promise<string[]> => {
  try {
    const apiKey = getGeminiAPIKey();

    if (!apiKey) {
      throw new Error('Gemini API key not configured');
    }

    const prompt = `Give 3 study tips for ${subject}.
Return ONLY JSON: ["tip1", "tip2", "tip3"]`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 512,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    const data = await response.json();

    // Extract text from response - handle multiple response formats
    let tipsText = '';
    
    if (data.candidates && data.candidates[0]) {
      const candidate = data.candidates[0];
      
      // Try standard format
      if (candidate.content && candidate.content.parts && candidate.content.parts[0] && candidate.content.parts[0].text) {
        tipsText = candidate.content.parts[0].text;
      }
      // Try alternative format
      else if (candidate.text) {
        tipsText = candidate.text;
      }
      // Try parts directly
      else if (candidate.parts && candidate.parts[0] && candidate.parts[0].text) {
        tipsText = candidate.parts[0].text;
      }
    }

    if (!tipsText) {
      console.error('Invalid Gemini API response structure:', data);
      throw new Error('Invalid response from Gemini API - unexpected response format');
    }

    let jsonText = tipsText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .replace(/^\s*```\s*/g, '')
      .replace(/\s*```\s*$/g, '')
      .trim();

    // Extract JSON if wrapped in other text
    const jsonMatch = jsonText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }

    let tips;
    try {
      tips = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('Failed to parse tips JSON:', jsonText);
      console.error('Original response:', tipsText);
      throw new Error(`Failed to parse tips response: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`);
    }
    return Array.isArray(tips) ? tips : [];
  } catch (error) {
    console.error('Error getting study tips:', error);
    throw new Error(
      `Failed to get study tips: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

/**
 * Predict future grades for subjects using Gemini AI
 */
export const predictSubjectGrades = async (
  subjects: { name: string; averageMark: number; hoursStudied: number }[]
): Promise<{ subject: string; grade: string; confidence: number; insight: string }[]> => {
  try {
    const apiKey = getGeminiAPIKey();
    if (!apiKey) return [];

    const subjectsData = subjects.map(s => 
      `${s.name}: Current Avg ${s.averageMark}%, Studied ${s.hoursStudied}h`
    ).join('\n');

    const prompt = `Based on this student data, predict their future grade (A+, A, B, C, S, W) and confidence level (0-100) for the final exam.
    
Data:
${subjectsData}

Return ONLY a JSON array like this:
[
  { "subject": "Math", "grade": "A", "confidence": 85, "insight": "Strong performance, keep it up." }
]`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 1024 },
        }),
      }
    );

    if (!response.ok) throw new Error('Gemini API error');

    const data = await response.json();
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    // Clean JSON
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) text = jsonMatch[0];

    return JSON.parse(text);
  } catch (error) {
    console.error('Error predicting grades:', error);
    return [];
  }
};
