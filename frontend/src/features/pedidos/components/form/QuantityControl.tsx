import React from 'react';

interface Props {
  value: number | string;
  setValue: (v: number | string) => void;
  disabled?: boolean;
  className?: string;
}

const QuantityControl: React.FC<Props> = ({ value, setValue, disabled = false, className }) => {
  const handleIncrement = () => setValue(Number(value) + 1);
  const handleDecrement = () => setValue(Math.max(0, Number(value) - 1));

  return (
    <div className={className}>
      <div className="mt-2 flex items-center">
        <input
          className="flex-1 px-4 py-3 border border-gray-200 rounded-lg text-lg text-center font-medium focus:outline-none focus:ring-1 focus:ring-[#5d5448] focus:border-[#5d5448]"
          type="text"
          inputMode="numeric"
          readOnly
          aria-label="Paquetes"
          value={value}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              handleIncrement();
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              handleDecrement();
            } else if (e.key === '+' || e.key === '=') {
              e.preventDefault(); handleIncrement();
            } else if (e.key === '-' || e.key === '_') {
              e.preventDefault(); handleDecrement();
            }
          }}
        />
        <div className="ml-2 flex flex-col space-y-1">
          <button type="button" aria-label="Agregar paquete" onClick={handleIncrement} disabled={disabled} className={`px-2 py-1 rounded ${!disabled ? 'bg-gray-100 hover:bg-gray-200' : 'bg-gray-50 opacity-50 cursor-not-allowed'}`}>▲</button>
          <button type="button" aria-label="Quitar paquete" onClick={handleDecrement} disabled={disabled} className={`px-2 py-1 rounded ${!disabled ? 'bg-gray-100 hover:bg-gray-200' : 'bg-gray-50 opacity-50 cursor-not-allowed'}`}>▼</button>
        </div>
      </div>
    </div>
  );
};

export default QuantityControl;