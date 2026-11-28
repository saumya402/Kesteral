import {z} from 'zod';const score=z.number().int().min(1).max(5);
export const rehearsalQuestionSchema=z.object({question:z.string().trim().min(4).max(240)}).refine(x=>x.question.split(/\s+/).length<=30,'Question must be at most 30 words');
export const rehearsalFeedbackSchema=z.object({scores:z.object({clarity:score,evidence:score,specificity:score,honesty:score,businessImpact:score}),comments:z.array(z.string().trim().min(2).max(300)).min(2).max(3),betterAnswer:z.string().trim().min(2).max(1000)}).refine(x=>x.betterAnswer.split(/\s+/).length<=90,'Better answer must be at most 90 words');
export const rehearsalSummarySchema=z.object({tips:z.array(z.string().trim().min(2).max(240)).length(3)});
