'use client';

import { useChat } from 'ai/react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import Avatar from '@/components/Avatar';
import { useState, useMemo, useEffect, useRef } from 'react';

const Typewriter = ({ 
  text, 
  speed = 25,
  onStart,
  onComplete,
  onUpdate 
}: { 
  text: string; 
  speed?: number;
  onStart?: () => void;
  onComplete?: () => void;
  onUpdate?: () => void;
}) => {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let i = 0;
    setDisplayedText("");
    onStart?.();

    const timer = setInterval(() => {
      setDisplayedText(text.slice(0, i + 1));
      i++;
      onUpdate?.(); 
      if (i >= text.length) {
        clearInterval(timer);
        onComplete?.();
      }
    }, speed);

    return () => clearInterval(timer);
  }, [text, speed]);

  return <span>{displayedText}</span>;
};

const LOVE_CONTRACT = "0x02bB8895f08166D03e95C099427F2C7c545D7777";

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit, isLoading, append } = useChat();
  const [loveCoin, setLoveCoin] = useState(0);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const paidMessages = useRef<Set<string>>(new Set());

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]); 

  const fetchRealBalance = async (wallet: string) => {
    try {
      const ethereum = (window as any).ethereum;
      if (!ethereum) return;
      const paddedAddress = wallet.toLowerCase().replace('0x', '').padStart(64, '0');
      const data = '0x70a08231' + paddedAddress; 
      const balanceHex = await ethereum.request({
        method: 'eth_call',
        params: [{ to: LOVE_CONTRACT, data: data }, 'latest']
      });
      if (balanceHex !== "0x") {
        const rawBalance = BigInt(balanceHex);
        const formattedBalance = Number(rawBalance / BigInt("1000000000000000000"));
        setLoveCoin(formattedBalance);
      }
    } catch (error) { console.error("Balance fetch error:", error); }
  };

  const connectWallet = async () => {
    const ethereum = typeof window !== 'undefined' ? (window as any).ethereum : null;
    if (ethereum) {
      try {
        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        const addr = accounts[0];
        setWalletAddress(addr);
        await fetchRealBalance(addr);
        return addr;
      } catch (err) { console.error(err); return null; }
    } else { alert("Please install MetaMask or Rabby Wallet!"); return null; }
  };

  const handleAction = async () => {
    try {
      const ethereum = (window as any).ethereum;
      if (!ethereum) {
        alert("Please install MetaMask!");
        return;
      }

      let currentAddr = walletAddress;
      if (!currentAddr) {
        currentAddr = await connectWallet();
      }
      
      if (currentAddr) {
        await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: currentAddr,
            to: LOVE_CONTRACT,
            value: '0x38D7EA4C68000', 
          }],
        });
        setLoveCoin(prev => prev + 100); 
      }
    } catch (error) {
      console.log("Action error:", error);
    }
  };

  useEffect(() => {
    const onFocus = () => {
      if (walletAddress) fetchRealBalance(walletAddress!);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [walletAddress]);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg?.role === 'assistant' && lastMsg.content.includes('[CHARGE_10]')) {
      if (!paidMessages.current.has(lastMsg.id)) {
        setLoveCoin(prev => Math.max(0, prev - 10));
        paidMessages.current.add(lastMsg.id); 
      }
    }
  }, [messages]);

  const handleCustomSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (input.toLowerCase().trim() === 'love') {
      if (loveCoin >= 10) {
        append({ role: 'user', content: 'love' });
      } else {
        append({ role: 'user', content: 'love [BROKE]' });
      }
      const fakeEvent = { target: { value: '' } } as any;
      handleInputChange(fakeEvent);
    } else {
      handleSubmit(e);
    }
  };

  let currentEmotion = 'idle'; 
  const lastAssistantMessage = messages.filter(m => m.role === 'assistant').pop()?.content || '';

  if (isLoading) currentEmotion = 'listen';
  else if (lastAssistantMessage.includes('[LAUGH]')) currentEmotion = 'laugh';
  else if (lastAssistantMessage.includes('[WINK]')) currentEmotion = 'wink';
  else if (lastAssistantMessage.includes('[FLIRT]')) currentEmotion = 'flirt';
  else if (lastAssistantMessage.includes('[BIG_SURPRISE]')) currentEmotion = 'big_surprise';
  else if (lastAssistantMessage.includes('[SURPRISE]')) currentEmotion = 'surprise';
  else if (lastAssistantMessage.includes('[OOOO]')) currentEmotion = 'oooo';
  else if (lastAssistantMessage.includes('[THINK_SMILE]')) currentEmotion = 'think_smile';
  else if (lastAssistantMessage.includes('[SMILE_TEETH]')) currentEmotion = 'smile_teeth';
  else if (lastAssistantMessage.includes('[TALK]')) currentEmotion = 'talk_body';
  else if (lastAssistantMessage.includes('[SMILE]')) currentEmotion = 'smile';

  const Render3DScene = useMemo(() => {
    return (
      <Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} />
        <pointLight position={[-10, -10, -10]} intensity={1} color="pink" />
        <Environment preset="city" />
        
        <Avatar isTalking={isTyping} emotion={isTyping ? 'talk_body' : currentEmotion} />
        
        <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={Math.PI / 2.4} maxPolarAngle={Math.PI / 2.4} />
      </Canvas>
    );
  }, [isTyping, currentEmotion]);

  return (
    <div className="flex flex-col md:flex-row w-full h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white">
      
      <div className="w-full md:w-[40%] h-[40vh] md:h-full relative border-b md:border-b-0 md:border-r border-pink-500/30">
        
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
          <div className="bg-black/50 backdrop-blur-md border border-pink-500 rounded-full px-4 py-2 flex items-center gap-2">
            <span className="text-2xl">🪙</span>
            <span className="font-bold text-pink-400">{loveCoin} LOVE COIN</span>
          </div>
          
          <button 
            onClick={handleAction}
            className="bg-gradient-to-r from-pink-600 to-purple-600 text-white text-[10px] font-bold py-2 px-4 rounded-full border border-pink-400 hover:scale-105 transition-all shadow-[0_0_15px_rgba(219,39,119,0.5)] cursor-pointer"
          >
            Connect Your Wallet and Get LOVE
          </button>
        </div>

        {Render3DScene}

        {isLoading && (
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-white text-black px-4 py-2 rounded-xl rounded-bl-none font-bold animate-pulse">
            Cupid is typing... 💬
          </div>
        )}
      </div>

      <div className="w-full md:w-[60%] h-[60vh] md:h-full flex flex-col bg-black/80 backdrop-blur-sm">
        
        <div className="flex-1 overflow-y-auto space-y-4 p-4 pb-24 scroll-smooth">
          {messages.length === 0 && (
            <div className="text-center mt-20 space-y-4">
              <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-600">
                Cupid AI
              </h1>
              <p className="text-gray-400 max-w-md mx-auto">
                Trade your LOVE for true love! 💸💘 I'm your AI wingman. Tell me exactly who you're looking for, and let's find your perfect match on Monad.
              </p>
            </div>
          )}
          
          {messages.map((m, index) => {
            const cleanContent = m.content.replace(/\[WINK\]|\[FLIRT\]|\[LAUGH\]|\[BIG_SURPRISE\]|\[SURPRISE\]|\[OOOO\]|\[THINK_SMILE\]|\[SMILE_TEETH\]|\[TALK\]|\[SMILE\]|\[CHARGE_10\]|\[BROKE\]/gi, '');
            
            if (m.role === 'assistant' && index === messages.length - 1 && isLoading) return null;

            return (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-4 rounded-2xl max-w-[85%] shadow-lg ${
                  m.role === 'user' 
                    ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-br-none' 
                    : 'bg-gray-800 border border-gray-700 text-gray-100 rounded-bl-none'
                }`}>
                  <span className="block font-bold text-xs mb-1 opacity-50">
                    {m.role === 'user' ? 'YOU' : 'CUPID'}
                  </span>

                  {m.role === 'assistant' && index === messages.length - 1 ? (
                    <Typewriter
                      text={cleanContent}
                      onStart={() => setIsTyping(true)}
                      onComplete={() => setIsTyping(false)}
                      onUpdate={scrollToBottom} 
                    />
                  ) : (
                    cleanContent
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleCustomSubmit} className="p-4 bg-gray-900 border-t border-gray-800 flex gap-2">
          <input
            className="flex-1 p-4 rounded-xl bg-gray-800 border border-gray-700 text-white focus:outline-none focus:border-pink-500 transition-all shadow-inner"
            value={input}
            placeholder="Give me LOVE, take your love... 🥰💘"
            onChange={handleInputChange}
          />
          <button 
            type="submit" 
            className="bg-pink-600 hover:bg-pink-500 text-white px-6 rounded-xl font-bold transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center gap-2"
            disabled={isLoading}
          >
            {isLoading ? '...' : 'Send 💘'}
          </button>
        </form>
      </div>
    </div>
  );
}