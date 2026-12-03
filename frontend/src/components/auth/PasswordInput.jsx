import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

function PasswordInput({ id, value, onChange, autoComplete, hasError, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="bv-auth-wrap">
      <input
        id={id}
        className={`bv-input has-toggle${hasError ? " has-error" : ""}`}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
      />
      <button type="button" className="bv-auth-eye" onClick={() => setShow(!show)}
              aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export default PasswordInput;