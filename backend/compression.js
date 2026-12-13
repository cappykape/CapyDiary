// backend/compression.js

function getCompressionRules(level, personaName, mood) {
    const baseRule = `Write a first-person diary entry in the exact voice and personality of ${personaName}. Summarize the conversation history below as your own experience chatting with your human today. Do NOT repeat the raw chat log.`;
    const moodRule = mood ? `The overall emotional vibe of this diary entry should reflect the mood: ${mood}.` : '';

    let lengthRule = '';
    if (level <= 25) {
        lengthRule = `Write a highly detailed diary entry with rich descriptions of how the conversation made you feel. Do not exceed 500 tokens.`;
    } else if (level <= 75) {
        lengthRule = `Write a balanced diary summary capturing the main events and your overall reaction. Do not exceed 250 tokens.`;
    } else {
        lengthRule = `Write a short, concise diary summary focusing only on the core takeaway of the chat. Do not exceed 100 tokens.`;
    }

    return [baseRule, moodRule, lengthRule].filter(Boolean).join('\n');
}

module.exports = { getCompressionRules };