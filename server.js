const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 3000;
const CHITKARA_EMAIL = process.env.CHITKARA_EMAIL || 'samiksha1201.be23@chitkara.edu.in';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

function generateFibonacci(n) {
    if (n <= 0) return [];
    if (n === 1) return [0];
    
    const fib = [0, 1];
    for (let i = 2; i < n; i++) {
        fib.push(fib[i - 1] + fib[i - 2]);
    }
    return fib;
}

function isPrime(num) {
    if (num < 2) return false;
    if (num === 2) return true;
    if (num % 2 === 0) return false;
    
    for (let i = 3; i <= Math.sqrt(num); i += 2) {
        if (num % i === 0) return false;
    }
    return true;
}

function filterPrimes(arr) {
    return arr.filter(num => isPrime(num));
}

function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
}

function calculateHCF(arr) {
    return arr.reduce((acc, num) => gcd(acc, num));
}

function calculateLCM(arr) {
    const lcm = (a, b) => (a * b) / gcd(a, b);
    return arr.reduce((acc, num) => lcm(acc, num));
}

async function getAIResponse(question) {
    if (!GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY not configured');
    }
    
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
        
        const response = await axios.post(url, {
            contents: [{
                parts: [{
                    text: `Answer this question with ONLY a single word or very short phrase (maximum 2-3 words). Do not add any explanation or extra text: ${question}`
                }]
            }],
            generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 20
            }
        });
        
        if (response.data && response.data.candidates && response.data.candidates[0]) {
            const text = response.data.candidates[0].content.parts[0].text;
            const answer = text.trim().split('\n')[0].replace(/[.*]/g, '').trim();
            return answer;
        }
        
        throw new Error('Invalid response from AI');
        
    } catch (error) {
        console.error('Gemini API Error:', error.response?.data || error.message);
        
        if (error.response?.status === 400) {
            throw new Error('Invalid API key or request');
        }
        if (error.response?.status === 403) {
            throw new Error('API key authentication failed');
        }
        
        throw new Error('AI service unavailable');
    }
}

app.post('/bfhl', async (req, res) => {
    try {
        const body = req.body;
        
        const validKeys = ['fibonacci', 'prime', 'lcm', 'hcf', 'AI'];
        const presentKeys = Object.keys(body).filter(key => validKeys.includes(key));
        
        if (presentKeys.length === 0) {
            return res.status(400).json({
                is_success: false,
                official_email: CHITKARA_EMAIL,
                error: 'No valid operation key found'
            });
        }
        
        if (presentKeys.length > 1) {
            return res.status(400).json({
                is_success: false,
                official_email: CHITKARA_EMAIL,
                error: 'Multiple operation keys found. Provide exactly one.'
            });
        }
        
        const key = presentKeys[0];
        const value = body[key];
        
        let data;
        
        switch (key) {
            case 'fibonacci':
                if (!Number.isInteger(value) || value < 0) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'Fibonacci requires a non-negative integer'
                    });
                }
                data = generateFibonacci(value);
                break;
                
            case 'prime':
                if (!Array.isArray(value)) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'Prime requires an array of integers'
                    });
                }
                if (!value.every(num => Number.isInteger(num))) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'All elements must be integers'
                    });
                }
                data = filterPrimes(value);
                break;
                
            case 'lcm':
                if (!Array.isArray(value) || value.length === 0) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'LCM requires a non-empty array of integers'
                    });
                }
                if (!value.every(num => Number.isInteger(num) && num > 0)) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'All elements must be positive integers'
                    });
                }
                data = calculateLCM(value);
                break;
                
            case 'hcf':
                if (!Array.isArray(value) || value.length === 0) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'HCF requires a non-empty array of integers'
                    });
                }
                if (!value.every(num => Number.isInteger(num) && num > 0)) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'All elements must be positive integers'
                    });
                }
                data = calculateHCF(value);
                break;
                
            case 'AI':
                if (typeof value !== 'string' || value.trim() === '') {
                    return res.status(400).json({
                        is_success: false,
                        official_email: CHITKARA_EMAIL,
                        error: 'AI requires a non-empty question string'
                    });
                }
                data = await getAIResponse(value);
                break;
        }
        
        res.status(200).json({
            is_success: true,
            official_email: CHITKARA_EMAIL,
            data: data
        });
        
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({
            is_success: false,
            official_email: CHITKARA_EMAIL,
            error: error.message || 'Internal server error'
        });
    }
});

app.get('/health', (req, res) => {
    res.status(200).json({
        is_success: true,
        official_email: CHITKARA_EMAIL
    });
});

app.use((req, res) => {
    res.status(404).json({
        is_success: false,
        error: 'Endpoint not found'
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Gemini API Key loaded: ${GEMINI_API_KEY ? 'Yes' : 'No'}`);
});