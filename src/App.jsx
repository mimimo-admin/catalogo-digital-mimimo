
import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Plus, Pencil, Trash2, LogOut, Store, Search, ImagePlus,
  Eye, EyeOff, MessageCircle, X, Package, LockKeyhole
} from 'lucide-react';

const env = import.meta.env;

const supabase = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
  ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
  : null;

const ADMIN = (env.VITE_ADMIN_EMAIL || 'mimimovariedades@gmail.com').toLowerCase();
const PHONE = (env.VITE_WHATSAPP || '558591145329').replace(/\D/g, '');
const money = n => Number(n || 0).toLocaleString('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});
const placeholder = 'https://placehold.co/700x700/f8edf2/9c7185?text=Mimim%C3%B4';

function App() {
  const [session, setSession] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(location.pathname === '/admin' ? 'admin' : 'catalog');
  const [category, setCategory] = useState('Todos');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // Estados da recuperação de senha
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [email, setEmail] = useState(ADMIN);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, s) => {
        setSession(s);

        if (event === 'PASSWORD_RECOVERY') {
          setRecoveryMode(true);
          setPage('admin');
          setNotice('');
        }
      });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [session]);

  async function loadProducts() {
    if (!supabase) {
      setProducts([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setNotice(error.message);
    else setProducts(data || []);

    setLoading(false);
  }

  const isAdmin = !!session &&
    session.user.email?.toLowerCase() === ADMIN;

  const categories = [
    'Todos',
    ...new Set(
      products
        .filter(p => p.active || isAdmin)
        .map(p => p.category)
        .filter(Boolean)
    )
  ];

  const visible = useMemo(() => products.filter(p =>
    (isAdmin || p.active) &&
    (category === 'Todos' || p.category === category) &&
    (
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(search.toLowerCase())
    )
  ), [products, category, search, isAdmin]);

  async function login(e) {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);

    if (!supabase) {
      return setNotice('Configure o Supabase antes de entrar.');
    }

    setBusy(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: fd.get('password')
    });

    setBusy(false);

    if (error) {
      setNotice('Não foi possível entrar: ' + error.message);
    } else {
      setRecoveryMode(false);
      setPage('admin');
      history.pushState({}, '', '/admin');
      setNotice('');
    }
  }

  // Envia o link de recuperação por e-mail
  async function recoverPassword() {
    if (!supabase) return;

    if (!email.trim()) {
      return setNotice('Informe seu e-mail.');
    }

    setBusy(true);
    setNotice('');

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: window.location.origin
      }
    );

    setBusy(false);

    if (error) {
      setNotice('Erro ao enviar recuperação: ' + error.message);
    } else {
      setNotice('Link enviado! Confira sua caixa de entrada e spam.');
    }
  }

  // Salva a nova senha somente após confirmação do usuário
  async function changePassword(e) {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);
    const password = fd.get('newPassword');
    const confirmation = fd.get('confirmPassword');

    if (password.length < 8) {
      return setNotice('A senha precisa ter pelo menos 8 caracteres.');
    }

    if (password !== confirmation) {
      return setNotice('As senhas não são iguais.');
    }

    setBusy(true);
    setNotice('');

    const { error } = await supabase.auth.updateUser({
      password: password
    });

    if (error) {
      setBusy(false);
      return setNotice('Erro ao alterar senha: ' + error.message);
    }

    await supabase.auth.signOut();

    setRecoveryMode(false);
    setPage('admin');
    history.pushState({}, '', '/admin');
    setBusy(false);
    setNotice('Senha alterada com sucesso! Entre com sua nova senha.');
  }

  async function logout() {
    await supabase.auth.signOut();
    setPage('catalog');
    history.pushState({}, '', '/');
  }

  async function saveProduct(e) {
    e.preventDefault();
    if (!isAdmin) return;

    setBusy(true);

    const fd = new FormData(e.currentTarget);
    let image_url = editing?.image_url || null;
    const file = fd.get('photo');

    if (file && file.size) {
      const ext = file.name.split('.').pop();
      const path = `${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('product-photos')
        .upload(path, file, { upsert: false });

      if (upErr) {
        setBusy(false);
        return setNotice('Erro ao enviar foto: ' + upErr.message);
      }

      image_url = supabase.storage
        .from('product-photos')
        .getPublicUrl(path).data.publicUrl;
    }

    const item = {
      name: fd.get('name').trim(),
      description: fd.get('description').trim(),
      price: Number(fd.get('price')),
      category: fd.get('category').trim() || 'Outros',
      image_url,
      active: fd.get('active') === 'on',
      updated_at: new Date().toISOString()
    };

    const result = editing
      ? await supabase.from('products').update(item).eq('id', editing.id)
      : await supabase.from('products').insert(item);

    setBusy(false);

    if (result.error) {
      setNotice('Erro ao salvar: ' + result.error.message);
    } else {
      setModal(false);
      setEditing(null);
      setNotice('Produto salvo com sucesso!');
      loadProducts();
    }
  }

  async function removeProduct(p) {
    if (!confirm(`Excluir "${p.name}"?`)) return;

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', p.id);

    if (error) setNotice(error.message);
    else {
      setNotice('Produto excluído.');
      loadProducts();
    }
  }

  async function toggleActive(p) {
    const { error } = await supabase
      .from('products')
      .update({ active: !p.active })
      .eq('id', p.id);

    if (error) setNotice(error.message);
    else loadProducts();
  }

  const wa = p =>
    `https://wa.me/${PHONE}?text=${encodeURIComponent(
      `Olá! Tenho interesse no produto ${p.name}, anunciado por ${money(p.price)}. Ainda está disponível?`
    )}`;

  // Tela para cadastrar a nova senha
  if (recoveryMode) {
    return (
      <main className="login-wrap">
        <section className="login-card">
          <Brand />
          <div className="eyebrow">NOVA SENHA</div>
          <h1>Redefinir senha</h1>
          <p>Cadastre sua nova senha de acesso ao painel Mimimô.</p>

          <form onSubmit={changePassword}>
            <label>Nova senha</label>
            <input
              name="newPassword"
              type="password"
              minLength="8"
              autoComplete="new-password"
              placeholder="Mínimo de 8 caracteres"
              required
            />

            <label>Confirmar nova senha</label>
            <input
              name="confirmPassword"
              type="password"
              minLength="8"
              autoComplete="new-password"
              placeholder="Digite novamente"
              required
            />

            <button className="primary" disabled={busy}>
              {busy ? 'Salvando...' : 'Salvar nova senha'}
            </button>
          </form>

          {notice && <p className="notice">{notice}</p>}
        </section>
      </main>
    );
  }

  // Tela de login administrativo
  if (page === 'admin' && !isAdmin) {
    return (
      <main className="login-wrap">
        <section className="login-card">
          <Brand />
          <div className="eyebrow">ÁREA RESTRITA</div>
          <h1>Painel administrativo</h1>
          <p>Entre para cadastrar e organizar os produtos da sua vitrine.</p>

          {!supabase && (
            <div className="warning">
              Configure o Supabase antes de entrar.
            </div>
          )}

          <form onSubmit={login}>
            <label>E-mail</label>
            <input
              name="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="username"
              required
            />

            <label>Senha</label>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Sua senha"
              required
            />

            <button className="primary" disabled={busy || !supabase}>
              <LockKeyhole size={17} />
              {busy ? 'Entrando...' : 'Entrar no painel'}
            </button>
          </form>

          <button
            type="button"
            className="text-btn"
            onClick={recoverPassword}
            disabled={busy || !supabase}
          >
            Esqueci minha senha
          </button>

          <button
            className="text-btn"
            onClick={() => {
              setPage('catalog');
              history.pushState({}, '', '/');
            }}
          >
            Voltar ao catálogo
          </button>

          {notice && <p className="notice">{notice}</p>}
        </section>
      </main>
    );
  }

  return (
    <>
      <header className="topbar">
        <Brand />
        <nav>
          <button
            className={page === 'catalog' ? 'nav-active' : ''}
            onClick={() => {
              setPage('catalog');
              history.pushState({}, '', '/');
            }}
          >
            Catálogo
          </button>

          {isAdmin ? (
            <button onClick={() => {
              setPage('admin');
              history.pushState({}, '', '/admin');
            }}>
              Gerenciar produtos
            </button>
          ) : (
            <button onClick={() => {
              setPage('admin');
              history.pushState({}, '', '/admin');
            }}>
              Área administrativa
            </button>
          )}

          {isAdmin && (
            <button onClick={logout}>
              <LogOut size={16} /> Sair
            </button>
          )}
        </nav>
      </header>

      <main className="container">
        {page === 'admin' && isAdmin ? (
          <>
            <section className="admin-heading">
              <div>
                <div className="eyebrow">SUA VITRINE, SUAS REGRAS</div>
                <h1>Gerenciar produtos</h1>
                <p>Cadastre, atualize e publique seus produtos quando quiser.</p>
              </div>

              <button
                className="primary"
                onClick={() => {
                  setEditing(null);
                  setModal(true);
                }}
              >
                <Plus size={18} /> Novo produto
              </button>
            </section>

            <div className="stats">
              <div><Package /><strong>{products.length}</strong><span>Produtos cadastrados</span></div>
              <div><Eye /><strong>{products.filter(p => p.active).length}</strong><span>Visíveis no catálogo</span></div>
              <div><EyeOff /><strong>{products.filter(p => !p.active).length}</strong><span>Ocultos</span></div>
            </div>

            <div className="admin-list">
              {products.length === 0 ? (
                <Empty text="Você ainda não cadastrou produtos. Clique em Novo produto para começar." />
              ) : products.map(p => (
                <article className="admin-row" key={p.id}>
                  <img src={p.image_url || placeholder} alt={p.name} />
                  <div className="admin-info">
                    <b>{p.name}</b>
                    <span>{p.category} · {money(p.price)}</span>
                    <small className={p.active ? 'status-on' : 'status-off'}>
                      {p.active ? 'Publicado' : 'Oculto'}
                    </small>
                  </div>

                  <div className="row-actions">
                    <button title="Editar" onClick={() => {
                      setEditing(p);
                      setModal(true);
                    }}><Pencil /></button>

                    <button
                      title={p.active ? 'Ocultar' : 'Publicar'}
                      onClick={() => toggleActive(p)}
                    >
                      {p.active ? <EyeOff /> : <Eye />}
                    </button>

                    <button title="Excluir" onClick={() => removeProduct(p)}>
                      <Trash2 />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow">ROUPINHAS E MIMOS COM AMOR</div>
                <h1>Pequenos detalhes,<br /><em>grandes momentos.</em></h1>
                <p>Escolha seus favoritos e fale com a gente pelo WhatsApp. Será um prazer atender você!</p>
                <a className="hero-link" href={`https://wa.me/${PHONE}`} target="_blank" rel="noreferrer">
                  <MessageCircle size={17} /> Fale com a Mimimô
                </a>
              </div>

              <div className="hero-art">
                <span>feito com carinho</span>
                <div className="hero-circle">M<span>♡</span></div>
              </div>
            </section>

            <section className="catalog-head">
              <div>
                <div className="eyebrow">NOSSA VITRINE</div>
                <h2>Catálogo de produtos</h2>
              </div>

              <div className="search">
                <Search size={18} />
                <input
                  placeholder="Buscar produto..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </section>

            <div className="filters">
              {categories.map(c => (
                <button
                  key={c}
                  className={category === c ? 'selected' : ''}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            {loading ? (
              <p className="center">Carregando produtos...</p>
            ) : visible.length === 0 ? (
              <Empty text="Ainda não há produtos publicados nesta categoria. Volte em breve!" />
            ) : (
              <section className="product-grid">
                {visible.map(p => (
                  <article className="product-card" key={p.id}>
                    <div className="product-photo">
                      <img src={p.image_url || placeholder} alt={p.name} />
                      {!p.active && isAdmin && <span className="hidden-tag">Oculto</span>}
                    </div>

                    <div className="product-content">
                      <small>{p.category}</small>
                      <h3>{p.name}</h3>
                      <p>{p.description}</p>

                      <div className="product-bottom">
                        <strong>{money(p.price)}</strong>
                        <a href={wa(p)} target="_blank" rel="noreferrer">
                          <MessageCircle size={16} /> Pedir pelo WhatsApp
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </>
        )}

        {notice && (
          <div className="toast" onClick={() => setNotice('')}>
            {notice}<X size={15} />
          </div>
        )}
      </main>

      <footer>
        <Brand />
        <p>Carinho em cada detalhe · Loja Mimimô</p>
        <small>Atendimento pelo WhatsApp</small>
      </footer>

      {modal && (
        <div className="overlay" onClick={() => setModal(false)}>
          <section className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">{editing ? 'ATUALIZAR' : 'NOVO CADASTRO'}</div>
                <h2>{editing ? 'Editar produto' : 'Adicionar produto'}</h2>
              </div>
              <button onClick={() => setModal(false)}><X /></button>
            </div>

            <form onSubmit={saveProduct}>
              <label>Nome do produto *</label>
              <input name="name" defaultValue={editing?.name || ''} placeholder="Ex.: Body mesversário ursinho" required />

              <label>Descrição</label>
              <textarea name="description" defaultValue={editing?.description || ''} placeholder="Conte os detalhes do produto..." rows="3" />

              <div className="two">
                <div>
                  <label>Preço de varejo (R$) *</label>
                  <input name="price" type="number" min="0" step="0.01" defaultValue={editing?.price ?? ''} placeholder="35,00" required />
                </div>
                <div>
                  <label>Categoria</label>
                  <input name="category" defaultValue={editing?.category || ''} placeholder="Ex.: Mesversário" />
                </div>
              </div>

              <label>Foto do produto {editing ? '(opcional para manter a atual)' : '*'}</label>
              <label className="upload">
                <ImagePlus />
                <span>Escolher foto (JPG, PNG ou WEBP; até 5 MB)</span>
                <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required={!editing} />
              </label>

              <label className="check">
                <input type="checkbox" name="active" defaultChecked={editing ? editing.active : true} />
                Exibir este produto no catálogo público
              </label>

              <button className="primary full" disabled={busy}>
                {busy ? 'Salvando...' : 'Salvar produto'}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

function Brand() {
  return (
    <a className="brand" href="/" onClick={e => {
      e.preventDefault();
      location.href = '/';
    }}>
      <span className="brand-mark">m</span>
      <span>
        <b>mimimô</b>
        <small>CARINHO EM CADA DETALHE</small>
      </span>
    </a>
  );
}

function Empty({ text }) {
  return (
    <div className="empty">
      <Store size={32} />
      <p>{text}</p>
    </div>
  );
}

export default App;
