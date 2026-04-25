import React from "react";

interface IntroBridgeProps {
  onContinue: () => void;
}

const IntroBridge: React.FC<IntroBridgeProps> = ({ onContinue }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-6">
      <div className="max-w-2xl text-center text-white">
        <h2 className="text-3xl md:text-5xl font-light tracking-wide mb-5">
          Digital Museum Introduction
        </h2>
        <p className="text-white/85 text-base md:text-lg leading-relaxed mb-8">
          This project is now the main implementation carrier replacing the
          previous prologue design. Enter to continue into the immersive 3D
          sequence.
        </p>
        <button
          onClick={onContinue}
          className="px-6 py-3 rounded-full bg-white/20 hover:bg-white/30 transition-colors text-white font-medium"
        >
          Continue to Prologue
        </button>
      </div>
    </div>
  );
};

export default IntroBridge;
