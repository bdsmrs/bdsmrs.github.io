/* Fonctions fournies par main.js aux autres modules, pour éviter qu'un module importe main.js
   (un module importé deux fois avec des adresses différentes serait exécuté deux fois). */
export const hooks = {
  /** change la langue et redessine la page (branché par main.js) */
  setLanguage: () => {},
};
