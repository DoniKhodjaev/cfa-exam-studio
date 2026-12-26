import { Component } from "react";
import { Head } from "./bits.jsx";

// Если страница упала, вместо пустого экрана — сообщение, а меню и остальные страницы работают
export class Guard extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) {
    return { err };
  }
  componentDidUpdate(prev) {
    if (this.state.err && prev.at !== this.props.at) this.setState({ err: null });
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="page narrow">
        <Head title="Страница не открылась" />
        <p>Прогресс сохранён. Обнови страницу, а если не поможет, открой другой раздел.</p>
        <div className="btns">
          <button className="btn main" onClick={() => location.reload()}>
            Обновить страницу
          </button>
          {this.props.at && (
            <a className="btn" href="#/">
              На главную
            </a>
          )}
        </div>
        <p className="muted small">{String(this.state.err?.message || this.state.err)}</p>
      </div>
    );
  }
}
