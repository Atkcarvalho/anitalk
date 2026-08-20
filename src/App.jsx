import React, { useState, useEffect, useCallback, useRef } from "react";
import { MessageCircle, Heart, Send, Star, TrendingUp, Rss, Film, Sparkles } from "lucide-react";
import { supabase } from "./supabaseClient";

const FONT_LINK_ID = "anitalk-fonts";

function useFonts() {
  useEffect(() => {
    if (document.getElementById(FONT_LINK_ID)) return;
    const link = document.createElement("link");
    link.id = FONT_LINK_ID;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);
}

function timeAgo(ts) {
  const diff = Math.max(0, Date.now() - new Date(ts).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d`;
}

function youtubeId(url) {
  if (!url) return null;
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

const tokens = {
  bg: "#0f0d1c",
  surface: "#1a1730",
  surface2: "#221e3f",
  border: "#332e57",
  pink: "#ff3d8a",
  cyan: "#34e8c4",
  text: "#f3f1fb",
  muted: "#948db3",
};

export default function App() {
  useFonts();

  const [nickname, setNickname] = useState(() => localStorage.getItem("anitalk-nickname") || "");
  const [nicknameDraft, setNicknameDraft] = useState("");
  const [tab, setTab] = useState("feed");

  const [posts, setPosts] = useState([]);
  const [chat, setChat] = useState([]);
  const [votes, setVotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [postAnime, setPostAnime] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postVideo, setPostVideo] = useState("");
  const [posting, setPosting] = useState(false);

  const [chatDraft, setChatDraft] = useState("");
  const chatEndRef = useRef(null);
  const [voteDraft, setVoteDraft] = useState("");

  const confirmNickname = () => {
    const name = nicknameDraft.trim();
    if (!name) return;
    localStorage.setItem("anitalk-nickname", name);
    setNickname(name);
  };

  const loadAll = useCallback(async () => {
    try {
      const [postsRes, chatRes, votesRes] = await Promise.all([
        supabase.from("posts").select("*").order("created_at", { ascending: false }).limit(200),
        supabase.from("chat_messages").select("*").order("created_at", { ascending: true }).limit(150),
        supabase.from("anime_votes").select("*"),
      ]);
      if (postsRes.error) throw postsRes.error;
      if (chatRes.error) throw chatRes.error;
      if (votesRes.error) throw votesRes.error;
      setPosts(postsRes.data || []);
      setChat(chatRes.data || []);
      setVotes(votesRes.data || []);
      setError(null);
    } catch (e) {
      setError("Não consegui conectar ao banco. Confira as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();

    // Realtime: qualquer mudança nas tabelas atualiza a tela na hora
    const channel = supabase
      .channel("anitalk-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, loadAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, loadAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "anime_votes" }, loadAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadAll]);

  useEffect(() => {
    if (tab === "chat") chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, tab]);

  const submitPost = async () => {
    if (!nickname || !postAnime.trim() || !postContent.trim()) return;
    setPosting(true);
    const { error: err } = await supabase.from("posts").insert({
      author: nickname,
      anime: postAnime.trim(),
      content: postContent.trim(),
      video: postVideo.trim() || null,
      likes: [],
    });
    if (err) setError("Não consegui publicar o post.");
    else {
      setPostAnime("");
      setPostContent("");
      setPostVideo("");
    }
    setPosting(false);
  };

  const toggleLike = async (post) => {
    if (!nickname) return;
    const liked = (post.likes || []).includes(nickname);
    const nextLikes = liked
      ? post.likes.filter((n) => n !== nickname)
      : [...(post.likes || []), nickname];
    const { error: err } = await supabase.from("posts").update({ likes: nextLikes }).eq("id", post.id);
    if (err) setError("Não consegui curtir o post.");
  };

  const sendChat = async () => {
    if (!nickname || !chatDraft.trim()) return;
    const text = chatDraft.trim();
    setChatDraft("");
    const { error: err } = await supabase.from("chat_messages").insert({ author: nickname, text });
    if (err) setError("Não consegui enviar a mensagem.");
  };

  const castVote = async () => {
    const name = voteDraft.trim();
    if (!name) return;
    setVoteDraft("");
    const existing = votes.find((v) => v.anime.toLowerCase() === name.toLowerCase());
    if (existing) {
      const { error: err } = await supabase
        .from("anime_votes")
        .update({ count: existing.count + 1 })
        .eq("id", existing.id);
      if (err) setError("Não consegui votar.");
    } else {
      const { error: err } = await supabase.from("anime_votes").insert({ anime: name, count: 1 });
      if (err) setError("Não consegui votar.");
    }
  };

  const rankedVotes = [...votes].sort((a, b) => b.count - a.count);

  if (!nickname) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: `radial-gradient(circle at 20% 20%, #241f45 0%, ${tokens.bg} 55%)`,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          color: tokens.text,
        }}
      >
        <div
          style={{
            background: tokens.surface,
            border: `1px solid ${tokens.border}`,
            borderRadius: "18px",
            padding: "40px 36px",
            width: "100%",
            maxWidth: "380px",
            textAlign: "center",
            boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "42px",
              letterSpacing: "2px",
              background: `linear-gradient(90deg, ${tokens.pink}, ${tokens.cyan})`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              marginBottom: "6px",
            }}
          >
            ANITALK
          </div>
          <p style={{ color: tokens.muted, fontSize: "13.5px", marginBottom: "26px", lineHeight: 1.5 }}>
            Poste, converse e vote nos seus animes favoritos. Escolhe um apelido pra entrar.
          </p>
          <input
            autoFocus
            value={nicknameDraft}
            onChange={(e) => setNicknameDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && confirmNickname()}
            placeholder="seu apelido"
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: tokens.surface2,
              border: `1px solid ${tokens.border}`,
              borderRadius: "10px",
              padding: "12px 14px",
              color: tokens.text,
              fontSize: "14px",
              outline: "none",
              marginBottom: "14px",
            }}
          />
          <button
            onClick={confirmNickname}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "10px",
              border: "none",
              background: `linear-gradient(90deg, ${tokens.pink}, #ff6fa8)`,
              color: "#1a0a12",
              fontWeight: 700,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            Entrar no AniTalk
          </button>
        </div>
      </div>
    );
  }

  const TabButton = ({ id, icon: Icon, label }) => (
    <button
      onClick={() => setTab(id)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "7px",
        padding: "9px 16px",
        borderRadius: "999px",
        border: `1px solid ${tab === id ? "transparent" : tokens.border}`,
        background: tab === id ? `linear-gradient(90deg, ${tokens.pink}, #ff6fa8)` : "transparent",
        color: tab === id ? "#1a0a12" : tokens.muted,
        fontWeight: 700,
        fontSize: "13px",
        cursor: "pointer",
      }}
    >
      <Icon size={15} />
      {label}
    </button>
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: `radial-gradient(circle at 15% 0%, #241f45 0%, ${tokens.bg} 45%)`,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        color: tokens.text,
        padding: "22px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "760px", margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "20px",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div
            style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "30px",
              letterSpacing: "1.5px",
              background: `linear-gradient(90deg, ${tokens.pink}, ${tokens.cyan})`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Sparkles size={22} color={tokens.cyan} />
            ANITALK
          </div>
          <div
            style={{
              fontSize: "12.5px",
              color: tokens.muted,
              background: tokens.surface,
              border: `1px solid ${tokens.border}`,
              padding: "6px 12px",
              borderRadius: "999px",
            }}
          >
            logado como <span style={{ color: tokens.text, fontWeight: 700 }}>{nickname}</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
          <TabButton id="feed" icon={Rss} label="Feed" />
          <TabButton id="chat" icon={MessageCircle} label="Chat" />
          <TabButton id="top" icon={TrendingUp} label="Top Animes" />
        </div>

        {error && <div style={{ color: tokens.pink, fontSize: "12.5px", marginBottom: "12px" }}>{error}</div>}

        {loading ? (
          <div style={{ color: tokens.muted, fontSize: "13px", padding: "40px 0", textAlign: "center" }}>
            Carregando...
          </div>
        ) : (
          <>
            {tab === "feed" && (
              <div>
                <div
                  style={{
                    background: tokens.surface,
                    border: `1px solid ${tokens.border}`,
                    borderRadius: "14px",
                    padding: "18px",
                    marginBottom: "20px",
                  }}
                >
                  <input
                    value={postAnime}
                    onChange={(e) => setPostAnime(e.target.value)}
                    placeholder="Nome do anime"
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      background: tokens.surface2,
                      border: `1px solid ${tokens.border}`,
                      borderRadius: "9px",
                      padding: "10px 12px",
                      color: tokens.text,
                      fontSize: "13.5px",
                      marginBottom: "10px",
                      outline: "none",
                    }}
                  />
                  <textarea
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="O que você achou? Compartilha sua opinião..."
                    rows={3}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      background: tokens.surface2,
                      border: `1px solid ${tokens.border}`,
                      borderRadius: "9px",
                      padding: "10px 12px",
                      color: tokens.text,
                      fontSize: "13.5px",
                      marginBottom: "10px",
                      outline: "none",
                      resize: "vertical",
                      fontFamily: "inherit",
                    }}
                  />
                  <input
                    value={postVideo}
                    onChange={(e) => setPostVideo(e.target.value)}
                    placeholder="Link de vídeo (YouTube) — opcional"
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      background: tokens.surface2,
                      border: `1px solid ${tokens.border}`,
                      borderRadius: "9px",
                      padding: "10px 12px",
                      color: tokens.text,
                      fontSize: "13.5px",
                      marginBottom: "12px",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={submitPost}
                    disabled={posting || !postAnime.trim() || !postContent.trim()}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "9px",
                      border: "none",
                      background:
                        posting || !postAnime.trim() || !postContent.trim()
                          ? tokens.border
                          : `linear-gradient(90deg, ${tokens.pink}, #ff6fa8)`,
                      color: "#1a0a12",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: posting ? "default" : "pointer",
                    }}
                  >
                    Publicar
                  </button>
                </div>

                {posts.length === 0 && (
                  <div style={{ color: tokens.muted, fontSize: "13px", textAlign: "center", padding: "30px 0" }}>
                    Nenhum post ainda. Seja o primeiro a compartilhar um anime!
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {posts.map((p) => {
                    const yt = youtubeId(p.video);
                    const liked = (p.likes || []).includes(nickname);
                    return (
                      <div
                        key={p.id}
                        style={{
                          background: tokens.surface,
                          border: `1px solid ${tokens.border}`,
                          borderRadius: "14px",
                          padding: "16px 18px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                          <div style={{ fontWeight: 700, fontSize: "13.5px" }}>{p.author}</div>
                          <div style={{ color: tokens.muted, fontSize: "12px" }}>{timeAgo(p.created_at)}</div>
                        </div>
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            background: tokens.surface2,
                            color: tokens.cyan,
                            fontSize: "11.5px",
                            fontWeight: 700,
                            padding: "3px 10px",
                            borderRadius: "999px",
                            marginBottom: "8px",
                          }}
                        >
                          <Film size={12} /> {p.anime}
                        </div>
                        <p style={{ fontSize: "13.5px", lineHeight: 1.55, margin: "0 0 10px" }}>{p.content}</p>
                        {yt && (
                          <div
                            style={{
                              position: "relative",
                              paddingBottom: "56.25%",
                              borderRadius: "10px",
                              overflow: "hidden",
                              marginBottom: "10px",
                              background: "#000",
                            }}
                          >
                            <iframe
                              src={`https://www.youtube.com/embed/${yt}`}
                              title="video"
                              allowFullScreen
                              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                            />
                          </div>
                        )}
                        <button
                          onClick={() => toggleLike(p)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            background: "transparent",
                            border: "none",
                            color: liked ? tokens.pink : tokens.muted,
                            fontSize: "12.5px",
                            fontWeight: 600,
                            cursor: "pointer",
                            padding: 0,
                          }}
                        >
                          <Heart size={15} fill={liked ? tokens.pink : "none"} />
                          {(p.likes || []).length}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "chat" && (
              <div
                style={{
                  background: tokens.surface,
                  border: `1px solid ${tokens.border}`,
                  borderRadius: "14px",
                  display: "flex",
                  flexDirection: "column",
                  height: "460px",
                }}
              >
                <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px" }}>
                  {chat.length === 0 && (
                    <div style={{ color: tokens.muted, fontSize: "13px", textAlign: "center", marginTop: "40px" }}>
                      Chat vazio. Manda a primeira mensagem!
                    </div>
                  )}
                  {chat.map((m) => (
                    <div key={m.id} style={{ marginBottom: "10px" }}>
                      <span style={{ fontWeight: 700, fontSize: "12.5px", color: tokens.cyan }}>{m.author}</span>
                      <span style={{ color: tokens.muted, fontSize: "11px", marginLeft: "8px" }}>
                        {timeAgo(m.created_at)}
                      </span>
                      <div style={{ fontSize: "13.5px", lineHeight: 1.4 }}>{m.text}</div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    padding: "12px 14px",
                    borderTop: `1px solid ${tokens.border}`,
                  }}
                >
                  <input
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendChat()}
                    placeholder="Escreva algo sobre anime..."
                    style={{
                      flex: 1,
                      background: tokens.surface2,
                      border: `1px solid ${tokens.border}`,
                      borderRadius: "9px",
                      padding: "10px 12px",
                      color: tokens.text,
                      fontSize: "13.5px",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={sendChat}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "42px",
                      borderRadius: "9px",
                      border: "none",
                      background: `linear-gradient(90deg, ${tokens.pink}, #ff6fa8)`,
                      color: "#1a0a12",
                      cursor: "pointer",
                    }}
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>
            )}

            {tab === "top" && (
              <div>
                <div
                  style={{
                    background: tokens.surface,
                    border: `1px solid ${tokens.border}`,
                    borderRadius: "14px",
                    padding: "16px 18px",
                    display: "flex",
                    gap: "10px",
                    marginBottom: "18px",
                  }}
                >
                  <input
                    value={voteDraft}
                    onChange={(e) => setVoteDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && castVote()}
                    placeholder="Nome do seu anime favorito"
                    style={{
                      flex: 1,
                      background: tokens.surface2,
                      border: `1px solid ${tokens.border}`,
                      borderRadius: "9px",
                      padding: "10px 12px",
                      color: tokens.text,
                      fontSize: "13.5px",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={castVote}
                    style={{
                      padding: "10px 18px",
                      borderRadius: "9px",
                      border: "none",
                      background: `linear-gradient(90deg, ${tokens.cyan}, #7ef7d8)`,
                      color: "#0a1a16",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Votar
                  </button>
                </div>

                {rankedVotes.length === 0 && (
                  <div style={{ color: tokens.muted, fontSize: "13px", textAlign: "center", padding: "30px 0" }}>
                    Ninguém votou ainda. Vote no seu favorito!
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {rankedVotes.map((v, i) => (
                    <div
                      key={v.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        background: tokens.surface,
                        border: `1px solid ${tokens.border}`,
                        borderRadius: "12px",
                        padding: "12px 16px",
                      }}
                    >
                      <div
                        style={{
                          fontFamily: "'Bebas Neue', sans-serif",
                          fontSize: "20px",
                          width: "30px",
                          color: i === 0 ? tokens.pink : i === 1 ? tokens.cyan : tokens.muted,
                        }}
                      >
                        {i + 1}
                      </div>
                      <div style={{ flex: 1, fontWeight: 600, fontSize: "13.5px" }}>{v.anime}</div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                          color: tokens.muted,
                          fontSize: "12.5px",
                        }}
                      >
                        <Star size={13} fill={tokens.pink} color={tokens.pink} />
                        {v.count}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
