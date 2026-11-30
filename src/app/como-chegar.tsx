// Como chegar: mapa com a clínica, posição do usuário pelo GPS, distância e rota no Google Maps ou Waze.
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { Aviso, Botao, Cartao } from '@/components/ui';
import { CLINICA } from '@/lib/config';
import { distanciaKm, formatarDistancia } from '@/lib/distancia';
import { cores, espaco, fontes, raio } from '@/lib/tema';

type Ponto = { latitude: number; longitude: number };

export default function ComoChegar() {
  const [clinica, setClinica] = useState<Ponto>({ latitude: CLINICA.latitude, longitude: CLINICA.longitude });
  const [eu, setEu] = useState<Ponto | null>(null);
  const [estado, setEstado] = useState<'pedindo' | 'ok' | 'negado' | 'erro'>('pedindo');

  useEffect(() => {
    let ativo = true;
    (async () => {
      // 1) ponto exato do número 495 pelo geocodificador do próprio celular (se falhar, usa o ponto da avenida)
      Location.geocodeAsync(CLINICA.enderecoCompleto)
        .then((r) => { if (ativo && r[0]) setClinica({ latitude: r[0].latitude, longitude: r[0].longitude }); })
        .catch(() => {});
      // 2) posição do usuário (GPS), só com permissão
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) { if (ativo) setEstado('negado'); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (ativo) { setEu({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }); setEstado('ok'); }
    })().catch(() => { if (ativo) setEstado('erro'); });
    return () => { ativo = false; };
  }, []);

  const km = eu ? distanciaKm(eu.latitude, eu.longitude, clinica.latitude, clinica.longitude) : null;
  const destino = encodeURIComponent(CLINICA.enderecoCompleto);

  return (
    <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.l, paddingBottom: espaco.xxl }}>
      <View style={st.mapaCaixa}>
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={{ ...clinica, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
          region={eu ? {
            latitude: (eu.latitude + clinica.latitude) / 2,
            longitude: (eu.longitude + clinica.longitude) / 2,
            latitudeDelta: Math.min(Math.max(Math.abs(eu.latitude - clinica.latitude) * 2.4, 0.02), 4),
            longitudeDelta: Math.min(Math.max(Math.abs(eu.longitude - clinica.longitude) * 2.4, 0.02), 4),
          } : undefined}
          showsUserLocation={estado === 'ok'}
          accessibilityLabel="Mapa com a localização da clínica">
          <Marker coordinate={clinica} title={CLINICA.nome} description={CLINICA.endereco} pinColor={cores.verdeEscuro} />
        </MapView>
      </View>

      <Cartao estilo={{ gap: 6 }}>
        <Text style={st.nome}>{CLINICA.nome}</Text>
        <Text style={st.texto}>{CLINICA.enderecoCompleto}</Text>
        {km != null ? (
          <View style={st.distancia}>
            <Text style={st.distanciaValor}>{formatarDistancia(km)}</Text>
            <Text style={st.texto}>de você, em linha reta</Text>
          </View>
        ) : null}
      </Cartao>

      {estado === 'pedindo' ? <Aviso tipo="info" icone="locate" texto="Buscando sua localização…" /> : null}
      {estado === 'negado' ? <Aviso tipo="alerta" icone="location" texto="Sem permissão de localização: o mapa mostra só a clínica. Você ainda pode abrir a rota." /> : null}
      {estado === 'erro' ? <Aviso tipo="erro" texto="Não conseguimos pegar sua localização. Verifique se o GPS está ligado." /> : null}

      <Botao titulo="Abrir rota no Google Maps" icone="navigate" onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destino}`)} />
      <Botao titulo="Abrir no Waze" icone="car" variante="secundario" onPress={() => Linking.openURL(`https://waze.com/ul?ll=${clinica.latitude},${clinica.longitude}&navigate=yes`)} />
      <Text style={st.nota}>{CLINICA.horario} · {CLINICA.coleta}</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  mapaCaixa: { height: 320, borderRadius: raio.l, overflow: 'hidden', borderWidth: 1, borderColor: cores.linha, backgroundColor: cores.menta },
  nome: { fontFamily: fontes.titulo, fontSize: 17, color: cores.tinta },
  texto: { fontFamily: fontes.texto, fontSize: 14, color: cores.suave, lineHeight: 20 },
  distancia: { flexDirection: 'row', alignItems: 'baseline', gap: espaco.s, marginTop: espaco.s },
  distanciaValor: { fontFamily: fontes.tituloForte, fontSize: 26, color: cores.verdeEscuro },
  nota: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave, textAlign: 'center' },
});
