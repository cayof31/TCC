import React, { useState, useContext } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, Alert, Image } from 'react-native';
import { AuthContext } from '../../contexts/AuthContexts';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const [isLogin, setIsLogin] = useState(true); // Alterna entre Login e Cadastro
  const [email, setEmail] = useState('');
  const [senha, setsenha] = useState('');
  const [nome, setnome] = useState('');
  
  const { signIn, signUp } = useContext(AuthContext);
  const router = useRouter();

  async function handleAuth() {
    try {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@sou\.ufmt\.br$/;

      if (isLogin) {
        await signIn({email, senha});
        console.log("Login realizado com sucesso");
        router.replace('/(tabs)'); // Vai para o mapa
      } else {
        // Validação no front também é bom
        console.log(email)
        if (!(emailRegex.test(email))) {
          Alert.alert("Erro", "Use seu email institucional (@sou.ufmt.br)");
          return;
        }
        await signUp({nome, email, senha});
        Alert.alert("Sucesso", "Cadastro realizado! Faça login.");
        setIsLogin(true);
      }
    } catch (error: any) {
      Alert.alert("Erro", error.response?.data?.error || "Ocorreu um erro");
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alerta UFMT </Text>
      
      {!isLogin && (
        <TextInput 
          placeholder="Seu Nome" 
          style={styles.input} 
          value={nome} onChangeText={setnome} 
        />
      )}
      
      <TextInput 
        placeholder="Email (@sou.ufmt.br)" 
        style={styles.input} 
        autoCapitalize="none"
        value={email} onChangeText={setEmail} 
      />
      
      <TextInput 
        placeholder="Senha" 
        secureTextEntry 
        style={styles.input} 
        value={senha} onChangeText={setsenha} 
      />

      <TouchableOpacity style={styles.button} onPress={handleAuth}>
        <Text style={styles.buttonText}>{isLogin ? 'ENTRAR' : 'CADASTRAR'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={{ marginTop: 20 }}>
        <Text style={styles.link}>
          {isLogin ? 'Não tem conta? Crie aqui' : 'Já tenho conta. Fazer Login'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f0f2f5' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 30, textAlign: 'center', color: '#2196F3' },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#ddd' },
  button: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold' },
  link: { color: '#666', textAlign: 'center' }
});