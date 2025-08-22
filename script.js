class DebateApp {
    constructor() {
        this.currentTopic = '';
        this.userPosition = '';
        this.aiPosition = '';
        this.currentRound = 1;
        this.debateHistory = [];
        this.currentDebate = [];
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadHistory();
    }

    bindEvents() {
        // 导航按钮
        document.getElementById('homeBtn').addEventListener('click', () => this.showPage('homePage'));
        document.getElementById('customBtn').addEventListener('click', () => this.showPage('customPage'));
        document.getElementById('historyBtn').addEventListener('click', () => this.showPage('historyPage'));

        // 辩题选择
        document.querySelectorAll('.topic-card').forEach(card => {
            card.addEventListener('click', () => {
                const topic = card.dataset.topic;
                this.startDebate(topic);
            });
        });

        // 自定义辩题
        document.getElementById('createTopicBtn').addEventListener('click', () => {
            const topic = document.getElementById('customTopic').value.trim();
            if (topic) {
                this.startDebate(topic);
            } else {
                alert('请输入辩题标题');
            }
        });

        // 立场选择
        document.getElementById('proBtn').addEventListener('click', () => this.selectPosition('正方'));
        document.getElementById('conBtn').addEventListener('click', () => this.selectPosition('反方'));

        // 发送观点
        document.getElementById('sendBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('userInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // 结束辩论
        document.getElementById('endDebateBtn').addEventListener('click', () => this.endDebate());
    }

    showPage(pageId) {
        // 隐藏所有页面
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        
        // 显示目标页面
        document.getElementById(pageId).classList.add('active');
        
        // 更新导航按钮状态
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        if (pageId === 'homePage') {
            document.getElementById('homeBtn').classList.add('active');
        } else if (pageId === 'customPage') {
            document.getElementById('customBtn').classList.add('active');
        } else if (pageId === 'historyPage') {
            document.getElementById('historyBtn').classList.add('active');
            this.displayHistory();
        }
    }

    startDebate(topic) {
        this.currentTopic = topic;
        this.currentRound = 1;
        this.currentDebate = [];
        
        document.getElementById('debateTitle').textContent = topic;
        document.getElementById('debateArea').style.display = 'none';
        document.getElementById('debateMessages').innerHTML = '';
        
        // 重置立场按钮
        document.querySelectorAll('.position-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        this.showPage('debatePage');
    }

    selectPosition(position) {
        this.userPosition = position;
        this.aiPosition = position === '正方' ? '反方' : '正方';
        
        // 更新按钮状态
        document.querySelectorAll('.position-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        if (position === '正方') {
            document.getElementById('proBtn').classList.add('selected');
        } else {
            document.getElementById('conBtn').classList.add('selected');
        }
        
        // 更新显示信息
        document.getElementById('userPosition').textContent = `您(${this.userPosition})`;
        document.getElementById('aiPosition').textContent = `AI(${this.aiPosition})`;
        document.getElementById('currentRound').textContent = this.currentRound;
        
        // 显示辩论区域
        document.getElementById('debateArea').style.display = 'block';
        
        // AI开场白
        this.addAIOpeningStatement();
    }

    async addAIOpeningStatement() {
        try {
            const apiKey = 'sk-0340d946851046c1a0cef9cc7d435276';
            const baseUrl = 'https://api.deepseek.com/v1';
            
            const systemPrompt = `你是一个专业的辩论选手，正在参与一场关于"${this.currentTopic}"的辩论。
你的立场是${this.aiPosition}。请发表开场陈述，阐述你的基本观点和立场。
开场白应该简洁有力，控制在150字以内。`;
            
            const response = await fetch(`${baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'deepseek-chat',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: '请发表你的开场陈述' }
                    ],
                    max_tokens: 200,
                    temperature: 0.8
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                const aiStatement = data.choices[0].message.content.trim();
                setTimeout(() => {
                    this.addMessage('ai', aiStatement, true);
                }, 1000);
            } else {
                throw new Error('API调用失败');
            }
        } catch (error) {
            console.error('AI开场白生成失败:', error);
            // 降级到预设开场白
            const fallbackStatements = {
                '正方': `作为${this.aiPosition}，我认为"${this.currentTopic}"这个观点存在明显的问题。`,
                '反方': `作为${this.aiPosition}，我坚决支持"${this.currentTopic}"这个观点。`
            };
            
            setTimeout(() => {
                this.addMessage('ai', fallbackStatements[this.aiPosition], true);
            }, 1000);
        }
    }

    sendMessage() {
        const input = document.getElementById('userInput');
        const message = input.value.trim();
        
        if (!message) {
            alert('请输入您的观点');
            return;
        }
        
        // 添加用户消息
        this.addMessage('user', message);
        input.value = '';
        
        // 禁用发送按钮
        const sendBtn = document.getElementById('sendBtn');
        const userInput = document.getElementById('userInput');
        sendBtn.disabled = true;
        userInput.disabled = true;
        sendBtn.textContent = 'AI思考中...';
        
        // 显示AI正在输入
        this.showTypingIndicator();
        
        // 生成AI回复
        setTimeout(async () => {
            const aiResponse = await this.generateAIResponse(message);
            this.hideTypingIndicator();
            this.addMessage('ai', aiResponse, true);
            this.currentRound++;
            document.getElementById('currentRound').textContent = this.currentRound;
            
            // 重新启用按钮
            sendBtn.disabled = false;
            userInput.disabled = false;
            sendBtn.textContent = '发送观点';
        }, 2000);
    }

    addMessage(sender, content, useTypewriter = false) {
        const messagesContainer = document.getElementById('debateMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        const headerDiv = document.createElement('div');
        headerDiv.className = 'message-header';
        headerDiv.textContent = sender === 'user' ? `您(${this.userPosition})` : `AI(${this.aiPosition})`;
        
        const contentDiv = document.createElement('div');
        
        if (useTypewriter && sender === 'ai') {
            contentDiv.className = 'typewriter-text';
            this.typewriterEffect(contentDiv, content);
        } else {
            contentDiv.textContent = content;
        }
        
        messageDiv.appendChild(headerDiv);
        messageDiv.appendChild(contentDiv);
        messagesContainer.appendChild(messageDiv);
        
        // 滚动到底部
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        // 保存到当前辩论记录
        this.currentDebate.push({
            sender: sender,
            position: sender === 'user' ? this.userPosition : this.aiPosition,
            content: content,
            timestamp: new Date().toISOString()
        });
    }

    typewriterEffect(element, text) {
        element.textContent = '';
        element.style.borderRight = '2px solid #48bb78';
        element.style.whiteSpace = 'pre-wrap';
        element.style.wordWrap = 'break-word';
        
        let i = 0;
        const speed = 50;
        
        const typeInterval = setInterval(() => {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                i++;
                const messagesContainer = document.getElementById('debateMessages');
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
            } else {
                clearInterval(typeInterval);
                setTimeout(() => {
                    element.style.borderRight = 'none';
                }, 1000);
            }
        }, speed);
    }

    showTypingIndicator() {
        const messagesContainer = document.getElementById('debateMessages');
        const typingDiv = document.createElement('div');
        typingDiv.className = 'typing-indicator';
        typingDiv.id = 'typingIndicator';
        
        typingDiv.innerHTML = `
            <div class="message-header">AI(${this.aiPosition}) 正在输入...</div>
            <div class="typing-dots">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;
        
        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    hideTypingIndicator() {
        const typingIndicator = document.getElementById('typingIndicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    async generateAIResponse(userMessage) {
        try {
            const response = await this.callDeepSeekAPI(userMessage);
            return response;
        } catch (error) {
            console.error('AI API调用失败:', error);
            // 降级到本地回复
            return this.getFallbackResponse();
        }
    }

    async callDeepSeekAPI(userMessage) {
        const apiKey = 'sk-0340d946851046c1a0cef9cc7d435276';
        const baseUrl = 'https://api.deepseek.com/v1';
        
        const systemPrompt = `你是一个专业的辩论选手，正在参与一场关于"${this.currentTopic}"的辩论。
你的立场是${this.aiPosition}。请根据对方的观点进行有力的反驳或支持，保持逻辑清晰、论据充分。
回复应该简洁有力，控制在200字以内。`;
        
        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: `对方观点：${userMessage}` }
                ],
                max_tokens: 300,
                temperature: 0.7
            })
        });
        
        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status}`);
        }
        
        const data = await response.json();
        return data.choices[0].message.content.trim();
    }

    getFallbackResponse() {
        const responses = {
            '正方': [
                '您提出的观点很有趣，但我认为还需要考虑更多的实际因素。从数据和研究来看...',
                '我理解您的立场，但是我们不能忽视这个问题可能带来的负面影响...',
                '虽然您的论点有一定道理，但我认为还有更重要的角度需要考虑...'
            ],
            '反方': [
                '我完全同意您刚才提到的部分观点，这进一步证实了我的立场...',
                '您的论述恰好支持了我的观点，让我来进一步阐述...',
                '正如您所说，这正是我想要强调的重点...'
            ]
        };
        
        const positionResponses = responses[this.aiPosition];
        return positionResponses[Math.floor(Math.random() * positionResponses.length)];
    }

    endDebate() {
        if (this.currentDebate.length === 0) {
            alert('辩论尚未开始');
            return;
        }
        
        // 保存辩论记录
        const debateRecord = {
            id: Date.now(),
            topic: this.currentTopic,
            userPosition: this.userPosition,
            aiPosition: this.aiPosition,
            rounds: this.currentRound - 1,
            messages: [...this.currentDebate],
            endTime: new Date().toISOString()
        };
        
        this.debateHistory.push(debateRecord);
        this.saveHistory();
        
        alert(`辩论已结束！共进行了 ${this.currentRound - 1} 轮辩论。记录已保存到历史记录中。`);
        this.showPage('homePage');
    }

    saveHistory() {
        localStorage.setItem('debateHistory', JSON.stringify(this.debateHistory));
    }

    loadHistory() {
        const saved = localStorage.getItem('debateHistory');
        if (saved) {
            this.debateHistory = JSON.parse(saved);
        }
    }

    displayHistory() {
        const historyList = document.getElementById('historyList');
        
        if (this.debateHistory.length === 0) {
            historyList.innerHTML = '<p class="empty-state">暂无辩论记录</p>';
            return;
        }
        
        historyList.innerHTML = '';
        
        // 按时间倒序显示
        const sortedHistory = [...this.debateHistory].reverse();
        
        sortedHistory.forEach(record => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            
            const date = new Date(record.endTime).toLocaleString('zh-CN');
            
            historyItem.innerHTML = `
                <div class="history-title">${record.topic}</div>
                <div class="history-meta">
                    ${date} | 您的立场: ${record.userPosition} | 共 ${record.rounds} 轮
                </div>
            `;
            
            historyItem.addEventListener('click', () => {
                this.viewHistoryDetail(record);
            });
            
            historyList.appendChild(historyItem);
        });
    }

    viewHistoryDetail(record) {
        // 重建辩论页面显示历史记录
        this.currentTopic = record.topic;
        this.userPosition = record.userPosition;
        this.aiPosition = record.aiPosition;
        
        document.getElementById('debateTitle').textContent = record.topic;
        document.getElementById('userPosition').textContent = `您(${record.userPosition})`;
        document.getElementById('aiPosition').textContent = `AI(${record.aiPosition})`;
        document.getElementById('currentRound').textContent = record.rounds;
        
        // 重建消息历史
        const messagesContainer = document.getElementById('debateMessages');
        messagesContainer.innerHTML = '';
        
        record.messages.forEach(msg => {
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${msg.sender}`;
            
            const headerDiv = document.createElement('div');
            headerDiv.className = 'message-header';
            headerDiv.textContent = msg.sender === 'user' ? `您(${msg.position})` : `AI(${msg.position})`;
            
            const contentDiv = document.createElement('div');
            contentDiv.textContent = msg.content;
            
            messageDiv.appendChild(headerDiv);
            messageDiv.appendChild(contentDiv);
            messagesContainer.appendChild(messageDiv);
        });
        
        // 隐藏输入区域，显示为只读模式
        document.querySelector('.input-area').style.display = 'none';
        document.getElementById('debateArea').style.display = 'block';
        
        // 添加返回按钮
        const backBtn = document.createElement('button');
        backBtn.textContent = '返回历史记录';
        backBtn.className = 'secondary-btn';
        backBtn.style.marginTop = '20px';
        backBtn.addEventListener('click', () => {
            document.querySelector('.input-area').style.display = 'flex';
            this.showPage('historyPage');
        });
        
        document.getElementById('debateArea').appendChild(backBtn);
        this.showPage('debatePage');
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new DebateApp();
});