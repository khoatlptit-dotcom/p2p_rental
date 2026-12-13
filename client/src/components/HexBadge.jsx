const HexBadge = ({ className = 'h-11 w-10', children }) => (
  <div className={`console-hex ${className}`}>
    <svg className="hx" viewBox="-6 -4 112 118" aria-hidden="true">
      <use href="#hexS" />
    </svg>
    <div className="console-hex-inner">{children}</div>
  </div>
);

export default HexBadge;
