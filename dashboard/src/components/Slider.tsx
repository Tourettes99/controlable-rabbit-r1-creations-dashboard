import React from 'react';

interface SliderProps {
    label: string;
    value: number;
    min: number;
    max: number;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const Slider: React.FC<SliderProps> = ({ label, value, min, max, onChange }) => {
    // Calculate percentage for background gradient
    const percentage = ((value - min) / (max - min)) * 100;
    const sliderId = label.toLowerCase().replace(/\s+/g, '-');

    return (
        <div className="flex flex-col gap-2 w-full mb-2">
            <div className="flex justify-between items-end">
                <label htmlFor={sliderId} className="text-xs uppercase tracking-widest text-[#cac4d0] font-semibold mr-4">
                    {label}
                </label>
                <span className="text-xs font-mono text-[#ff6d00] bg-[#49454f] px-2 py-0.5 rounded whitespace-nowrap">
                    {value}%
                </span>
            </div>
            <input
                id={sliderId}
                name={sliderId}
                type="range"
                min={min}
                max={max}
                value={value}
                onChange={onChange}
                className="w-full appearance-none h-2 rounded-lg cursor-pointer bg-[#49454f]"
                style={{
                    background: `linear-gradient(to right, #ff6d00 0%, #ff6d00 ${percentage}%, #49454f ${percentage}%, #49454f 100%)`
                }}
            />
            <style>{`
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 18px;
          width: 18px;
          border-radius: 50%;
          background: #ff6d00;
          cursor: pointer;
          margin-top: -3px; /* You need to specify a margin in Chrome, but in Firefox and IE it is automatic */
          box-shadow: 0 1px 3px rgba(0,0,0,0.3);
          border: 2px solid #fff;
        }
      `}</style>
        </div>
    );
};
