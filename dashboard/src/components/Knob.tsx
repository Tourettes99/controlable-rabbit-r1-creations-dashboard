import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface KnobProps {
    label: string;
    min: number;
    max: number;
    value: number;
    onChange: (value: number) => void;
    step?: number;
}

export const Knob: React.FC<KnobProps> = ({ label, min, max, value, onChange, step = 1 }) => {
    const [isDragging, setIsDragging] = useState(false);
    const knobRef = useRef<HTMLDivElement>(null);
    const startYRef = useRef<number>(0);
    const startValueRef = useRef<number>(0);

    // Convert value to degrees (0 to 270)
    const angle = ((value - min) / (max - min)) * 270 - 135; // -135 to +135 range

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging) return;
            const deltaY = startYRef.current - e.clientY;
            const pixelSensitivity = 2; // Pixels per value unit

            let newValue = startValueRef.current + (deltaY / pixelSensitivity) * step;
            newValue = Math.max(min, Math.min(max, newValue));

            // Snap to step
            newValue = Math.round(newValue / step) * step;

            onChange(newValue);
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, min, max, onChange, step]);

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        startYRef.current = e.clientY;
        startValueRef.current = value;
    };

    return (
        <div className="flex flex-row items-center gap-4 justify-end w-full px-4">
            {/* Left Side: Label and Value */}
            <div className="flex flex-col items-end">
                <span className="text-xs uppercase tracking-widest text-[#cac4d0] font-semibold select-none text-right">
                    {label}
                </span>
                <div className="h-[1px] w-12 bg-gradient-to-l from-[#ff6d00] to-transparent my-1" />
                <span className="text-2xl font-bold font-mono text-[#ff6d00]">
                    {value}%
                </span>
            </div>

            {/* Right Side: Knob */}
            <div
                ref={knobRef}
                className="knob-container relative active:cursor-grabbing shrink-0"
                onMouseDown={handleMouseDown}
            >
                <motion.div
                    className="w-full h-full rounded-full relative"
                    animate={{ rotate: angle }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                >
                    <div className="knob-indicator" />
                </motion.div>
            </div>
        </div>
    );
};
