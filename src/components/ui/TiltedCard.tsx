'use client';

import React, { useRef, useState, CSSProperties } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

interface TiltedCardProps {
    imageSrc?: string;
    altText?: string;
    captionText?: string;
    containerHeight?: string | number;
    containerWidth?: string | number;
    imageHeight?: string | number;
    imageWidth?: string | number;
    rotateAmplitude?: number;
    scaleOnHover?: number;
    showMobileWarning?: boolean;
    showTooltip?: boolean;
    displayOverlayContent?: boolean;
    overlayContent?: React.ReactNode;
    children?: React.ReactNode;
    className?: string;
    style?: CSSProperties;
}

export default function TiltedCard({
    imageSrc,
    altText = 'Tilted card image',
    captionText = '',
    containerHeight = '300px',
    containerWidth = '100%',
    imageHeight = '300px',
    imageWidth = '300px',
    rotateAmplitude = 12,
    scaleOnHover = 1.05,
    showMobileWarning = false,
    showTooltip = true,
    displayOverlayContent = false,
    overlayContent,
    children,
    className = '',
    style = {}
}: TiltedCardProps) {
    const ref = useRef<HTMLDivElement>(null);

    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [rotateAmplitude, -rotateAmplitude]), { stiffness: 300, damping: 30 });
    const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-rotateAmplitude, rotateAmplitude]), { stiffness: 300, damping: 30 });
    const scale = useSpring(1, { stiffness: 300, damping: 30 });
    const opacity = useSpring(0, { stiffness: 100, damping: 20 });
    const textOpacity = useTransform(opacity, [0, 1], [0, 1]); // Link to wrapper opacity

    function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const xPct = mouseX / width - 0.5;
        const yPct = mouseY / height - 0.5;
        x.set(xPct);
        y.set(yPct);
    }

    function handleMouseEnter() {
        scale.set(scaleOnHover);
        opacity.set(1);
    }

    function handleMouseLeave() {
        x.set(0);
        y.set(0);
        scale.set(1);
        opacity.set(0);
    }

    return (
        <div
            ref={ref}
            className={`tilted-card-container ${className}`}
            style={{
                height: containerHeight,
                width: containerWidth,
                position: 'relative', // Ensure relative positioning for overlay
                perspective: '1000px', // Crucial for 3D effect
                ...style
            }}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <motion.div
                className="tilted-card-inner"
                style={{
                    width: '100%',
                    height: '100%',
                    position: 'relative',
                    transformStyle: 'preserve-3d',
                    rotateX,
                    rotateY,
                    scale,
                    borderRadius: 'inherit' // Inherit from parent
                }}
            >
                {/* Render Image or Children as "Background" */}
                {imageSrc ? (
                    <motion.img
                        src={imageSrc}
                        alt={altText}
                        className="tilted-card-img"
                        style={{
                            width: imageWidth,
                            height: imageHeight,
                            objectFit: 'cover',
                            borderRadius: 'inherit',
                            display: 'block' // Remove extra space
                        }}
                    />
                ) : (
                    <div style={{ width: '100%', height: '100%', borderRadius: 'inherit', transformStyle: 'preserve-3d' }}>
                        {children}
                    </div>
                )}

                {/* Overlay Content (Always rendered if visible, z-index managed) */}
                {(displayOverlayContent) && (
                    <motion.div
                        className="tilted-card-overlay"
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: 'inherit',
                            transformStyle: 'preserve-3d', // Ensure children can be pushed forward
                            pointerEvents: 'none' // Don't block clicks on underlying children by default
                        }}
                    >
                        <div style={{ width: '100%', height: '100%', transform: 'translateZ(30px)', pointerEvents: 'auto' }}> {/* Push content forward and re-enable clicks */}
                            {overlayContent}
                        </div>
                    </motion.div>
                )}

                {/* Tooltip/Caption */}
                {showTooltip && captionText && (
                    <motion.div
                        className="tilted-card-caption"
                        style={{
                            position: 'absolute',
                            bottom: '12px',
                            left: '12px',
                            zIndex: 10,
                            backgroundColor: 'rgba(0,0,0,0.6)', // Slightly darker
                            color: '#fff',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: 500,
                            opacity: textOpacity,
                            transform: 'translateZ(40px)', // Push further forward
                            backdropFilter: 'blur(4px)',
                            pointerEvents: 'none' // Don't block clicks
                        }}
                    >
                        {captionText}
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
}
