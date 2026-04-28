import React, { useEffect, useState } from "react";

interface TransitionScreenProps {
  active: boolean;
  onFinished: () => void;
}

const TransitionScreen: React.FC<TransitionScreenProps> = ({ active, onFinished }) => {
  const [visible, setVisible] = useState(false);
  const [showPaper, setShowPaper] = useState(false);

  useEffect(() => {
    if (active) {
      setVisible(true);
      // After zoom/fade starts, show the paper texture
      const timer = setTimeout(() => {
        setShowPaper(true);
      }, 800);
      
      // Complete transition
      const finishTimer = setTimeout(() => {
        onFinished();
      }, 2500);

      return () => {
        clearTimeout(timer);
        clearTimeout(finishTimer);
      };
    } else {
      setVisible(false);
      setShowPaper(false);
    }
  }, [active, onFinished]);

  if (!visible) return null;

  return (
    <div 
      className={`fixed inset-0 z-[100] transition-opacity duration-1000 ease-in-out ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ pointerEvents: active ? 'all' : 'none' }}
    >
      {/* 3D Zoom Blur Overlay */}
      <div className="absolute inset-0 bg-[#F5EEDD]/70 backdrop-blur-md animate-pulse opacity-40" />
      
      {/* Paper Texture Overlay */}
      <div 
        className={`absolute inset-0 transition-opacity duration-1500 ease-out bg-[#F7F1E1] ${
          showPaper ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='paperNoise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.04' numOctaves='5' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23paperNoise)' opacity='0.08'/%3E%3C/svg%3E")`,
        }}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center text-[#1A1612]">
           <div className="w-px h-24 bg-[#8B7355] mb-8 animate-grow-v" />
           <h2 className="text-4xl font-serif tracking-[0.5em] mb-4 opacity-0 animate-fade-in-up">
              下一章 · 官府篇
           </h2>
           <p className="text-xs uppercase tracking-[0.2em] opacity-0 animate-fade-in-up-delay">
              Sequence III: The Imperial Governance
           </p>
        </div>
      </div>
      
      <style>{`
        @keyframes grow-v {
          from { transform: scaleY(0); transform-origin: top; }
          to { transform: scaleY(1); transform-origin: top; }
        }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-grow-v { animation: grow-v 1.2s cubic-bezier(0.4, 0, 0.2, 1) forwards; }
        .animate-fade-in-up { animation: fade-in-up 1s ease-out 0.8s forwards; }
        .animate-fade-in-up-delay { animation: fade-in-up 1s ease-out 1.2s forwards; }
      `}</style>
    </div>
  );
};

export default TransitionScreen;
