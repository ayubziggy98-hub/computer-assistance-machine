const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');

// ==========================================
// API KEYS ZAKO SAHIHI
// ==========================================
let GROQ_API_KEY = localStorage.getItem("groq_key");
let TAVILY_API_KEY = localStorage.getItem("tavily_key");

if (!GROQ_API_KEY || !TAVILY_API_KEY) {
    GROQ_API_KEY = prompt("Tafadhali weka Groq API Key yako (inaanza na gsk_):");
    TAVILY_API_KEY = prompt("Tafadhali weka Tavily API Key yako (inaanza na tvly-):");
    
    if (GROQ_API_KEY && TAVILY_API_KEY) {
        localStorage.setItem("groq_key", GROQ_API_KEY);
        localStorage.setItem("tavily_key", TAVILY_API_KEY);
    } else {
        alert("Huwezi kutumia mfumo bila API Keys!");
    }
}

async function sendMessage() {
    const text = userInput.value.trim();
    if (text === "") return;

    // 1. Onyesha swali la mtumiaji
    addMessage(text, 'user');
    userInput.value = '';

    // 2. Onyesha "inafikiri"
    const thinkingDiv = addMessage("Searching the web...", 'ai');

    try {
        // ===== Hatua ya Kwanza: Tafuta mtandao kwa Tavily =====
        const tavilyRes = await fetch("https://api.tavily.com/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                api_key: TAVILY_API_KEY,
                query: text,
                search_depth: "basic", 
                max_results: 3,
                include_answer: false
            })
        });
        const tavilyData = await tavilyRes.json();
        
        let searchContext = "";
        if (tavilyData.results && tavilyData.results.length > 0) {
            searchContext = tavilyData.results.map((r, i) => 
                `[Source ${i+1}] ${r.title}: ${r.content}`
            ).join("\n\n");
        } else {
            searchContext = "No search results found.";
        }

        // ===== Hatua ya Pili: Tuma kwa Groq kwa jibu =====
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: "openai/gpt-oss-120b", 
                messages: [
                    {
                        role: "system",
                        content: `You are a computer expert. Answer the user's question based on the following web search information. If the info is not enough, use your own knowledge. Be concise and accurate.\n\nWeb Search Info:\n${searchContext}`
                    },
                    { role: "user", content: text }
                ],
                temperature: 0.3
            })
        });
        
        const groqData = await groqRes.json();
        
        if(groqData.error) {
             throw new Error(groqData.error.message);
        }

        const aiReply = groqData.choices[0].message.content;

        // 3. Onyesha jibu la AI
        thinkingDiv.querySelector('.text').innerText = aiReply;

    } catch (error) {
        thinkingDiv.querySelector('.text').innerText = "Error: " + error.message;
        console.error(error);
    }
}

function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', sender);

    const avatar = document.createElement('div');
    avatar.classList.add('avatar');
    avatar.innerText = sender === 'user' ? '👤' : '🤖';

    const textDiv = document.createElement('div');
    textDiv.classList.add('text');
    textDiv.innerText = text;

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(textDiv);
    chatBox.appendChild(messageDiv);

    chatBox.scrollTop = chatBox.scrollHeight;
    
    return messageDiv; 
}

function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

function startNewChat() {
    chatBox.innerHTML = `
        <div class="message ai">
            <div class="avatar">🤖</div>
            <div class="text">Hello! I am your Computer Assistance AI. How can I help you today?</div>
        </div>
    `;
}