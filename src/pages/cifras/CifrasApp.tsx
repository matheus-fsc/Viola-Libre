import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ArtistList } from './ArtistList';
import { SongList } from './SongList';
import { CifraViewer } from './CifraViewer';
import { TimingEditorPage } from './TimingEditorPage';
import { GrafoPage } from './GrafoPage';
import { MashupPage } from './MashupPage';
import { MashupsPage } from './MashupsPage';

export const CifrasApp: React.FC = () => {
  return (
    <div className="w-full h-full bg-[var(--color-winxp-bg)] flex flex-col font-sans text-black relative">
      <Routes>
        <Route path="/cifras" element={<ArtistList />} />
        {/* Segmento fixo vence o parâmetro: sem esta linha "mashup" seria lido como artista. */}
        <Route path="/cifras/mashup" element={<MashupPage />} />
        {/* Antes de `:artistSlug/*`, que leria "mashup/todos" como uma cifra. */}
        <Route path="/cifras/mashup/todos" element={<MashupsPage />} />
        <Route path="/cifras/:artistSlug" element={<SongList />} />
        <Route path="/cifras/:artistSlug/:songSlug/timing" element={<TimingEditorPage />} />
        {/* Antes do curinga `:artistSlug/*`, senão o CifraViewer engoliria a rota. */}
        <Route path="/cifras/:artistSlug/:songSlug/grafo" element={<GrafoPage />} />
        <Route path="/cifras/:artistSlug/*" element={<CifraViewer />} />
        {/* Rota desconhecida: tabFromPathname já a trouxe pra aba de cifras, mas nenhuma
            rota daqui casava e a janela abria vazia. Manda pro explorador.
            Seguro porque CifrasApp só monta quando activeTab === 'cifras'. */}
        <Route path="*" element={<Navigate to="/cifras" replace />} />
      </Routes>
    </div>
  );
};
