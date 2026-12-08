import React from 'react';
import { OsAppId } from '../../types';

export const PixelAppIcon: React.FC<{ id: OsAppId; size?: number }> = ({
  id,
  size = 32,
}) => {
  switch (id) {
    case 'archivedb':
      // Manila archive folder with divider & document sheet
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="3" width="6" height="2" fill="#d4b36a" />
          <rect x="1" y="5" width="14" height="9" fill="#c79e4c" />
          <rect x="2" y="4" width="12" height="3" fill="#f4eedc" />
          <rect x="3" y="5" width="7" height="1" fill="#4a443c" />
          <rect x="1" y="6" width="14" height="8" fill="#dfb968" />
          <rect x="1" y="13" width="14" height="1" fill="#7c5d22" />
          <rect x="14" y="6" width="1" height="8" fill="#7c5d22" />
          <rect x="1" y="3" width="6" height="1" fill="#f0d592" />
          <rect x="5" y="9" width="6" height="2" fill="#8f6d2c" />
        </svg>
      );
    case 'pictures':
      // Vintage framed photo with mountain & sun
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="2" width="14" height="12" fill="#5c4632" />
          <rect x="2" y="3" width="12" height="10" fill="#e6decb" />
          <rect x="3" y="4" width="10" height="7" fill="#6ea4c4" />
          <rect x="10" y="5" width="2" height="2" fill="#ffe27a" />
          <polygon points="3,11 7,6 10,11" fill="#3a6b4e" />
          <polygon points="8,11 11,7 13,11" fill="#2c543c" />
          <rect x="1" y="13" width="14" height="1" fill="#2b2016" />
        </svg>
      );
    case 'commissary':
      // Wooden/metal supply crate with red seal
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="3" width="12" height="11" fill="#b88d54" />
          <rect x="2" y="3" width="12" height="2" fill="#d6ae72" />
          <rect x="2" y="7" width="12" height="2" fill="#8c6738" />
          <rect x="2" y="12" width="12" height="2" fill="#7a582e" />
          <rect x="2" y="3" width="2" height="11" fill="#9c7542" />
          <rect x="12" y="3" width="2" height="11" fill="#8c6738" />
          <rect x="6" y="6" width="4" height="4" fill="#9e2a2e" />
          <rect x="7" y="7" width="2" height="2" fill="#f0d98c" />
        </svg>
      );
    case 'pony':
      // Cute winged imp icon for 《天堂征服者》
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          {/* Sky badge background */}
          <rect x="1" y="1" width="14" height="14" fill="#52a8e8" />
          <rect x="1" y="10" width="14" height="5" fill="#d6f0ff" />
          {/* Little wings */}
          <rect x="2" y="7" width="3" height="3" fill="#44223a" />
          <rect x="11" y="7" width="3" height="3" fill="#44223a" />
          {/* Horns */}
          <rect x="5" y="3" width="2" height="2" fill="#ffd866" />
          <rect x="9" y="3" width="2" height="2" fill="#ffd866" />
          {/* Cute red imp head & body */}
          <rect x="5" y="5" width="6" height="5" fill="#e03c4e" />
          <rect x="6" y="10" width="4" height="3" fill="#b82538" />
          {/* Eyes */}
          <rect x="6" y="7" width="1" height="2" fill="#ffffff" />
          <rect x="9" y="7" width="1" height="2" fill="#ffffff" />
        </svg>
      );
    case 'recycle':
      // Metal mesh office recycle bin
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="3" width="10" height="2" fill="#a8b0b4" />
          <rect x="5" y="2" width="6" height="1" fill="#7c8488" />
          <rect x="4" y="5" width="8" height="9" fill="#8b9398" />
          <rect x="5" y="6" width="1" height="7" fill="#4e5458" />
          <rect x="7" y="6" width="2" height="7" fill="#585f64" />
          <rect x="10" y="6" width="1" height="7" fill="#4e5458" />
          <rect x="4" y="13" width="8" height="1" fill="#3a3f42" />
        </svg>
      );
    case 'calc':
      // Retro pocket calculator
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="1" width="10" height="14" fill="#484e52" />
          <rect x="4" y="2" width="8" height="12" fill="#6b7276" />
          <rect x="5" y="3" width="6" height="3" fill="#9ab898" />
          <rect x="5" y="7" width="2" height="2" fill="#dcdad2" />
          <rect x="8" y="7" width="2" height="2" fill="#dcdad2" />
          <rect x="5" y="10" width="2" height="2" fill="#dcdad2" />
          <rect x="8" y="10" width="2" height="2" fill="#c96b38" />
        </svg>
      );
    case 'paint':
      // Artist palette & brush
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="4" width="11" height="8" fill="#d9c29c" />
          <rect x="4" y="3" width="7" height="10" fill="#d9c29c" />
          <rect x="4" y="5" width="2" height="2" fill="#c93038" />
          <rect x="7" y="4" width="2" height="2" fill="#2b6cb0" />
          <rect x="10" y="6" width="2" height="2" fill="#e6b83c" />
          <rect x="5" y="9" width="2" height="2" fill="#2f855a" />
          <rect x="10" y="10" width="2" height="2" fill="#404040" />
          <rect x="11" y="2" width="2" height="5" fill="#6b4423" />
        </svg>
      );
    case 'rulepatch':
      // Retro circuit board / rule-patch terminal chip
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="2" width="12" height="12" fill="#18281c" />
          <rect x="3" y="3" width="10" height="10" fill="#27422e" />
          <rect x="4" y="5" width="8" height="1" fill="#82e68e" />
          <rect x="4" y="8" width="5" height="1" fill="#82e68e" />
          <rect x="9" y="8" width="3" height="2" fill="#f2c45a" />
          <rect x="4" y="11" width="8" height="1" fill="#e86274" />
        </svg>
      );
    case 'fable':
      // Vintage cassette / allegory fable cartridge
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="3" width="14" height="10" fill="#3a2f46" />
          <rect x="2" y="4" width="12" height="8" fill="#5e4c70" />
          <rect x="3" y="5" width="10" height="3" fill="#f3e5c8" />
          <rect x="4" y="9" width="3" height="2" fill="#1c1624" />
          <rect x="9" y="9" width="3" height="2" fill="#1c1624" />
          <rect x="5" y="6" width="6" height="1" fill="#c94f68" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="2" width="12" height="12" fill="#c0c0c0" stroke="#404040" strokeWidth="1" />
          <rect x="4" y="5" width="8" height="2" fill="#000080" />
        </svg>
      );
  }
};
