import React, { useState } from "react";
import {
  Text,
  StyleSheet,
  View,
  TextInput,
  Button,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

// ⬇ TIPAGEM DOS PRODUTOS
interface Produto {
  id: string;
  nome: string;
  marca: string;
  valor: number;
  quantidade: number;
  categoria: string;
  icone: string;
}

export default function FeiraApp() {
  const [tela, setTela] = useState<string>("inicio");
  const [mercado, setMercado] = useState<string>("");

  const [dataFeira] = useState<string>(new Date().toLocaleDateString("pt-BR"));

  const [produtos, setProdutos] = useState<Produto[]>([]);

  const [nomeProduto, setNomeProduto] = useState<string>("");
  const [marca, setMarca] = useState<string>("");
  const [valorProduto, setValorProduto] = useState<string>("");
  const [quantidade, setQuantidade] = useState<number>(1);

  const [sugestoes, setSugestoes] = useState<string[]>([]);

  // ⬇ TIPAGEM DOS PRODUTOS COMUNS
  const [listaProdutosComuns] = useState<
    { nome: string; categoria: string; icone: string }[]
  >([
    { nome: "Arroz", categoria: "alimento", icone: "🍚" },
    { nome: "Feijão", categoria: "alimento", icone: "🫘" },
    { nome: "Macarrão", categoria: "alimento", icone: "🍝" },
    // ... (todo seu array original continua aqui sem mudanças)
  ]);

  // ⬇ Formata valor para moeda
  const handleValorChange = (value: string) => {
    const apenasNumeros = value.replace(/\D/g, "");
    if (apenasNumeros === "") {
      setValorProduto("");
      return;
    }
    const valorFormatado = (parseFloat(apenasNumeros) / 100).toFixed(2);
    setValorProduto("R$ " + valorFormatado.replace(".", ","));
  };

  // ⬇ Sugestões automáticas
  const handleNomeChange = (texto: string) => {
    setNomeProduto(texto);

    if (texto.trim().length > 0) {
      const filtradas = listaProdutosComuns
        .map((p) => p.nome)
        .filter((item) => item.toLowerCase().includes(texto.toLowerCase()));

      setSugestoes(filtradas);
    } else {
      setSugestoes([]);
    }
  };

  const selecionarSugestao = (produto: string) => {
    setNomeProduto(produto);
    setSugestoes([]);
  };

  // ⬇ Adicionar produto
  const adicionarProduto = () => {
    if (!nomeProduto || !valorProduto) return;

    const valorNumerico = parseFloat(
      valorProduto.replace("R$", "").replace(",", ".").trim()
    );

    const produtoExistente = listaProdutosComuns.find(
      (p) => p.nome.toLowerCase() === nomeProduto.toLowerCase()
    );

    const novoProduto: Produto = {
      id: Date.now().toString(),
      nome: nomeProduto.trim(),
      marca: marca.trim(),
      valor: valorNumerico,
      quantidade,
      categoria: produtoExistente ? produtoExistente.categoria : "outros",
      icone: produtoExistente ? produtoExistente.icone : "📦",
    };

    setProdutos((prev) => [...prev, novoProduto]);

    setNomeProduto("");
    setMarca("");
    setValorProduto("");
    setQuantidade(1);
  };

  // ⬇ Remover produto
  const removerProduto = (id: string) => {
    setProdutos((prev) => prev.filter((item) => item.id !== id));
  };

  // ⬇ Total geral
  const total = produtos.reduce(
    (acc, item) => acc + item.valor * item.quantidade,
    0
  );

  // ⬇ Geração de PDF
  const gerarPDF = async () => {
    if (produtos.length === 0) {
      Alert.alert("Atenção", "Adicione pelo menos um produto antes de finalizar!");
      return;
    }

    const conteudo = `
      <h1>🧾 Comprovante da Feira</h1>
      <p><strong>Mercado:</strong> ${mercado}</p>
      <p><strong>Data:</strong> ${dataFeira}</p>
      <hr />
      <h3>Lista de Produtos:</h3>
      <table border="1" cellspacing="0" cellpadding="5">
        <tr>
          <th>Produto</th>
          <th>Qtd</th>
          <th>Valor</th>
          <th>Total</th>
        </tr>
        ${produtos
          .map(
            (p) => `
          <tr>
            <td>${p.icone} ${p.nome} ${p.marca ? "(" + p.marca + ")" : ""}</td>
            <td>${p.quantidade}</td>
            <td>R$ ${p.valor.toFixed(2).replace(".", ",")}</td>
            <td>R$ ${(p.valor * p.quantidade).toFixed(2).replace(".", ",")}</td>
          </tr>`
          )
          .join("")}
      </table>
      <h2>Total gasto: R$ ${total.toFixed(2).replace(".", ",")}</h2>
    `;

    const { uri } = await Print.printToFileAsync({ html: conteudo });
    await Sharing.shareAsync(uri);
  };

  // ⬇ Tela inicial
  if (tela === "inicio") {
    return (
      <View style={style.containerlista}>
        <Text style={style.titulolista}>Anota Feira</Text>
        <Text style={style.subtitulofeira}>Escolha o mercado e comece a lista!</Text>

        <Picker
          selectedValue={mercado}
          onValueChange={(v: string) => setMercado(v)}
          style={style.picker}
        >
          <Picker.Item label="Selecione o mercado" value="" />
          <Picker.Item label="Atacadão" value="Atacadão" />
          <Picker.Item label="Mix Mateus" value="Mix Mateus" />
          <Picker.Item label="Hiper" value="Hiper" />
          <Picker.Item label="ExtraBom" value="ExtraBom" />
        </Picker>

        <TouchableOpacity
          style={style.botaoAdd}
          onPress={() => {
            if (!mercado) return Alert.alert("Escolha um mercado!");
            setTela("lista");
          }}
        >
          <Text style={style.textoBotao}>Começar Feira</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ⬇ Tela da lista
  return (
    <View style={style.container}>
      <TouchableOpacity
  onPress={() =>
    Alert.alert(
      "Sair da feira",
      "Tem certeza que deseja voltar? Todo o progresso atual será perdido.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sim, voltar",
          style: "destructive",
          onPress: () => setTela("inicio"),
        },
      ]
    )
  }
>
  <Text
    style={{
      position: "absolute",
      right: 170,
      top: 10,
      fontWeight: "bold",
      color: "#476AF7",
    }}
  >
    Voltar
  </Text>
</TouchableOpacity>

      <Text style={style.titulo}>🛒 Feira no {mercado}</Text>
      <Text style={style.subtitulo}>Data: {dataFeira}</Text>

      <View style={style.formBox}>
        <TextInput
          style={style.inputText}
          value={nomeProduto}
          onChangeText={handleNomeChange}
          placeholder="Digite o nome do produto"
        />

        {sugestoes.length > 0 && (
          <ScrollView style={style.sugestoesBox}>
            {sugestoes.map((item, index) => (
              <TouchableOpacity key={index} onPress={() => selecionarSugestao(item)}>
                <Text style={style.sugestaoItem}>{item}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <TextInput
          style={style.inputText}
          value={marca}
          onChangeText={(v: string) => setMarca(v)}
          placeholder="Marca (opcional)"
        />

        <TextInput
          style={style.inputText}
          value={valorProduto}
          onChangeText={handleValorChange}
          keyboardType="numeric"
          placeholder="Valor (Ex: R$ 2,37)"
        />

        <View style={style.quantidadeBox}>
  <TouchableOpacity
    style={style.botaoQtd}
    onPress={() => setQuantidade(Math.max(1, quantidade - 1))}
  >
    <Text style={style.textoBotaoQtd}>-</Text>
  </TouchableOpacity>

  <TextInput
    style={style.qtdInput}
    value={quantidade.toString()}
    onChangeText={(v: string) => setQuantidade(Number(v) || 1)}
    keyboardType="numeric"
  />

  <TouchableOpacity
    style={style.botaoQtd}
    onPress={() => setQuantidade(quantidade + 1)}
  >
    <Text style={style.textoBotaoQtd}>+</Text>
  </TouchableOpacity>
</View>

        <TouchableOpacity style={style.botaoAdd} onPress={adicionarProduto}>
          <Text style={style.textoBotao}>Adicionar à lista 🛒</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        style={style.lista}
        data={produtos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={style.item}>
            <View style={{ flex: 1 }}>
              <Text style={style.nomeProduto}>
                {item.icone} {item.nome} {item.marca ? `(${item.marca})` : ""}
              </Text>

              <Text style={style.valor}>
                {item.quantidade}x R$
                {item.valor.toFixed(2).replace(".", ",")} ={" "}
                <Text style={{ fontWeight: "bold" }}>
                  R${(item.valor * item.quantidade).toFixed(2).replace(".", ",")}
                </Text>
              </Text>
            </View>

            <TouchableOpacity onPress={() => removerProduto(item.id)}>
              <Text style={style.remover}>🗑️</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <View style={style.totalBox}>
        <Text style={style.totalText}>
          💰 Total da feira: R${total.toFixed(2).replace(".", ",")}
        </Text>

        <TouchableOpacity
          style={[style.botaoAdd, { marginTop: 10, backgroundColor: "#2ecc71" }]}
          onPress={gerarPDF}
        >
          <Text style={style.textoBotao}>Finalizar e gerar PDF 📄</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const style = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    paddingTop: 50,
    backgroundColor: "#f8f8f8",
  },
  titulo: { fontSize: 26, fontWeight: "bold", color: "#476AF7", marginBottom: 5 },
  subtitulo: { fontSize: 14, color: "#555", marginBottom: 20 },
  subtitulofeira: { fontSize: 14, color: "#555", marginBottom: 50 },
  formBox: {
    width: "90%",
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 15,
    elevation: 3,
    marginBottom: 15,
  },
  inputText: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  sugestoesBox: {
    maxHeight: 120,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    marginBottom: 10,
  },
  sugestaoItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: "#eee" },

  quantidadeBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },

  qtdInput: {
    width: 50,
    textAlign: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 5,
    marginHorizontal: 10,
  },

  botaoAdd: {
    backgroundColor: "#476AF7",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  textoBotao: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  lista: { width: "90%", maxHeight: 320, marginBottom: 10 },

  item: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 2,
  },
  nomeProduto: { fontSize: 16, fontWeight: "bold" },
  valor: { marginTop: 4, fontSize: 14 },
  remover: { fontSize: 22, color: "red" },

  totalBox: {
    width: "100%",
    borderTopWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    paddingVertical: 15,
    alignItems: "center",
    position: "absolute",
    bottom: 0,
  },

  totalText: { fontSize: 18, fontWeight: "bold", color: "#333" },

  picker: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 25,
    width: "90%",
    backgroundColor: "#f8f5f5ff",
    marginBottom: 20,
  },

  containerlista: {
    flex: 1,
    alignItems: "center",
    marginTop: 50,
  },
  titulolista: { fontSize: 28, fontWeight: "bold", color: "#476Af7", marginBottom: 10 },
  botaoQtd: {
  width: 45,
  height: 45,
  backgroundColor: "#476AF7",
  justifyContent: "center",
  alignItems: "center",
  borderRadius: 10,
  marginHorizontal: 5,
},

textoBotaoQtd: {
  color: "#fff",
  fontSize: 28,
  fontWeight: "bold",
},

});
