import { ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import "./Auth.css";

function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="bv-auth">
      <section className="bv-auth-brand">
        <h2>Bitcoin forecasts you can actually check.</h2>
        <p>Compare models against an honest baseline and practise trading with virtual money.</p>
        <ul className="bv-auth-points">
          <li>
            <span className="ico"><TrendingUp size={20} /></span>
            <div><b>Next-day predictions</b><span className="sub">Random Forest, XGBoost, LSTM and a stacked ensemble.</span></div>
          </li>
          <li>
            <span className="ico"><ShieldCheck size={20} /></span>
            <div><b>Honest results</b><span className="sub">Every model is scored against "tomorrow = today".</span></div>
          </li>
          <li>
            <span className="ico"><Wallet size={20} /></span>
            <div><b>Paper trading</b><span className="sub">Start with a virtual $10,000 wallet. No real money.</span></div>
          </li>
        </ul>
      </section>

      <section className="bv-auth-side">
        <div className="bv-auth-card">
          <h1>{title}</h1>
          <p className="bv-auth-sub">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}

export default AuthLayout;